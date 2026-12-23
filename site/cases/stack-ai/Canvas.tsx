import { Button, Popover, WorkflowSurface, type WorkflowPoint } from "@limo-ui/react"
import {
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  FileText,
  Keyboard,
  Maximize,
  Minus,
  Plus,
  Sparkles,
  TextCursorInput,
  X,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { connectionIssue, kinds, status, type Step, type Graph, type Run } from "./workflow"

export const icons = { input: TextCursorInput, model: Sparkles, output: FileText }
const width = 208
const height = 148
type Props = {
  graph: Graph
  selected: Step
  run?: Run
  running: boolean
  choose: (id: string) => void
  change: (graph: Graph) => void
  move: (id: string, point: WorkflowPoint) => void
}
function NodeBody({ node, run }: { node: Step; run?: Run }) {
  const Icon = icons[node.kind]
  const state = status(run, node.id)
  const State = state === "complete" ? CheckCircle2 : state === "error" ? CircleAlert : CircleDashed
  return (
    <>
      <span className="sa-row">
        <span className="sa-icon" data-kind={node.kind}>
          <Icon size={18} />
        </span>
        <strong dir="auto">{node.label || "Untitled"}</strong>
      </span>
      <span aria-hidden="true" className="sa-excerpt">
        {run?.outputs[node.id] ?? node.text}
      </span>
      <span aria-hidden="true" className="sa-foot sa-row">
        {kinds[node.kind]}
        <span className="sa-state" data-state={state}>
          <State size={13} />
          {state}
        </span>
      </span>
    </>
  )
}

function useLayout(props: Props) {
  const { graph, selected } = props
  const viewport = useRef<HTMLDivElement>(null)
  const [space, setSpace] = useState({ w: 880, h: 520 })
  const [zoom, setManualZoom] = useState<number>()
  const [fit, setFit] = useState<{ w: number; h: number; vertical: boolean }>()
  // Keep the same logical positions across breakpoints. The canvas origin stays
  // fixed when a card is moved beyond the initial extent.
  const vertical = space.w < 670
  const nodes = vertical ? graph.nodes.map((n) => ({ ...n, x: n.y, y: n.x * 0.77 })) : graph.nodes
  function move(id: string, { x, y }: WorkflowPoint) {
    props.move(id, vertical ? { x: y / 0.77, y: x } : { x, y })
  }
  const base = vertical ? { w: 516, h: 639 } : { w: 846, h: 456 }
  const w = Math.max(base.w, ...nodes.map((n) => n.x + width + 30))
  const h = Math.max(base.h, ...nodes.map((n) => n.y + height + 30))
  function setZoom(next?: number) {
    setManualZoom(next)
    if (next === undefined) setFit({ w, h, vertical })
  }
  const frame = fit?.vertical === vertical ? fit : base
  const scale = zoom ?? Math.max(0.7, Math.min(space.w / frame.w, space.h / frame.h, 1.2))
  const marginLeft = Math.max(0, (space.w / scale - frame.w) / 2)
  const marginTop = Math.max(0, (space.h / scale - frame.h) / 2)
  useEffect(() => {
    const host = viewport.current!
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => setSpace({ w: host.clientWidth, h: host.clientHeight }))
    observer.observe(host)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const host = viewport.current!
    const active =
      host.querySelector<HTMLElement>(".sa-card:focus") ??
      host.querySelector<HTMLElement>('[aria-pressed="true"].sa-card')!
    if (!active) return
    const box = active.getBoundingClientRect(),
      clip = host.getBoundingClientRect()
    if (box.left < clip.left + 10 || box.right > clip.right - 10)
      host.scrollLeft += (box.left + box.right - clip.left - clip.right) / 2
    if (box.top < clip.top + 10 || box.bottom > clip.bottom - 10)
      host.scrollTop += (box.top + box.bottom - clip.top - clip.bottom) / 2
  }, [graph, selected.id, scale, space.w, space.h])
  return { viewport, nodes, w, h, scale, setZoom, marginLeft, marginTop, vertical, move }
}

export function Canvas(props: Props) {
  const { graph, selected, choose, change, run, running } = props
  const [link, setLink] = useState<{ graph: Graph; id: string; error?: string }>()
  const source = link?.graph === graph && !running ? graph.nodes.find((n) => n.id === link.id) : undefined
  const { viewport, nodes, w, h, scale, setZoom, marginLeft, marginTop, vertical, move } = useLayout(props)
  useEffect(() => {
    if (running) setLink(undefined)
  }, [running])
  function cancel() {
    viewport.current?.querySelector<HTMLButtonElement>('.limo-workflow-port[aria-pressed="true"]')?.focus()
    setLink(undefined)
  }
  function connect(from: string, to: string) {
    const edge = { from, to }
    const error = connectionIssue(graph, edge)
    if (error) {
      setLink({ graph, id: from, error })
      return
    }
    change({ ...graph, edges: [...graph.edges, edge] })
    setLink(undefined)
    choose(to)
  }
  return (
    <div
      className="sa-canvas"
      onKeyDown={(e) => {
        if (e.key === "Escape" && source) cancel()
      }}
    >
      <div className="sa-hint sa-row" role="status">
        {source ? (
          <>
            <Button variant="secondary" size="sm" iconOnly aria-label="Cancel connection" onClick={cancel}>
              <X size={15} />
            </Button>
            {link?.error ?? "Select a destination for " + source.label}
          </>
        ) : (
          <>
            {graph.nodes.length} nodes <span>·</span> {graph.edges.length} connections
          </>
        )}
      </div>
      <div className="sa-viewport" dir="ltr" ref={viewport}>
        <WorkflowSurface
          label="Workflow canvas"
          style={{ width: w, height: h, marginLeft, marginTop, zoom: scale }}
          nodeSize={{ width, height }}
          orientation={vertical ? "vertical" : "horizontal"}
          nodes={nodes.map((node) => ({
            ...node,
            label: node.label || "Untitled",
            description: kinds[node.kind] + ", " + status(run, node.id) + ". Arrow keys move this node.",
            content: <NodeBody node={node} run={run} />,
            className: "sa-card",
            input: node.kind !== "input",
            output: node.kind !== "output",
          }))}
          edges={graph.edges}
          selectedId={selected.id}
          sourceId={source?.id}
          onNodeMove={move}
          onSelect={choose}
          onSourceChange={
            running ? undefined : (id) => setLink(id === undefined ? undefined : { graph, id })
          }
          onConnect={connect}
        />
      </div>
      <CanvasTools scale={scale} setZoom={setZoom} />
    </div>
  )
}

function CanvasTools({ scale, setZoom }: { scale: number; setZoom: (next: number | undefined) => void }) {
  return (
    <div className="sa-tools sa-row">
      <div className="sa-zoom sa-row">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label="Zoom out"
          disabled={scale <= 0.6}
          onClick={() => setZoom(Math.max(0.6, scale - 0.1))}
        >
          <Minus size={15} />
        </Button>
        {Math.round(scale * 100)}%
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label="Zoom in"
          disabled={scale >= 1.5}
          onClick={() => setZoom(Math.min(1.5, scale + 0.1))}
        >
          <Plus size={15} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label="Reset zoom"
          onClick={() => setZoom(undefined)}
        >
          <Maximize size={15} />
        </Button>
      </div>
      <Popover
        title="Canvas controls"
        trigger={
          <Button size="sm" variant="secondary" aria-label="Canvas controls" iconOnly>
            <Keyboard size={17} />
          </Button>
        }
        side="top"
        align="end"
      >
        Drag a node or use arrow keys to move it. Press the outgoing port, then select a destination. Escape
        cancels a connection. Scroll to explore the canvas.
      </Popover>
    </div>
  )
}
