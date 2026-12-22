import { Button, Popover, type WorkflowPoint } from "@limo-ui/react"
import {
  ArrowUpRight,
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
import { useEffect, useRef, useState, type PointerEvent } from "react"
import { connectionIssue, kinds, status, type Step, type Graph, type Run } from "./workflow"

export const icons = { input: TextCursorInput, model: Sparkles, output: FileText }
const width = 208
const height = 148
const offsets: Record<string, number[]> = {
  ArrowLeft: [-16, 0],
  ArrowRight: [16, 0],
  ArrowUp: [0, -16],
  ArrowDown: [0, 16],
}
type Props = {
  graph: Graph
  selected: Step
  run?: Run
  running: boolean
  choose: (id: string) => void
  change: (graph: Graph) => void
  move: (id: string, point: WorkflowPoint) => void
}
function curve(start: WorkflowPoint, end: WorkflowPoint, vertical: boolean) {
  if (vertical) {
    const x = start.x + width / 2,
      y = start.y + height,
      tx = end.x + width / 2
    const bend = Math.max(26, Math.abs(end.y - y) / 2)
    return `M${x},${y} C${x},${y + bend} ${tx},${end.y - bend} ${tx},${end.y}`
  }
  const x = start.x + width,
    y = start.y + height / 2,
    ty = end.y + height / 2
  const bend = Math.max(36, Math.abs(end.x - x) / 2)
  return `M${x},${y} C${x + bend},${y} ${end.x - bend},${ty} ${end.x},${ty}`
}

function useDrag({ graph, move }: Props, scale: number, vertical: boolean) {
  const drag = useRef<{ node: Step; start: WorkflowPoint; point: WorkflowPoint; id: number } | null>(null)
  function paint(element: HTMLElement, node: Step) {
    const card = element.parentElement!
    card.style.left = node.x + "px"
    card.style.top = node.y + "px"
    const lookup = (id: string) => (id === node.id ? node : graph.nodes.find((n) => n.id === id)!)
    card.parentElement!.querySelectorAll("path[data-edge]").forEach((path, i) => {
      const edge = graph.edges[i]
      if (edge.from === node.id || edge.to === node.id)
        path.setAttribute("d", curve(lookup(edge.from), lookup(edge.to), vertical))
    })
  }
  function finish(e: PointerEvent<HTMLButtonElement>, cancel = false) {
    const draft = drag.current
    if (!draft || e.pointerId !== draft.id) return
    drag.current = null
    if (cancel) paint(e.currentTarget, draft.node)
    else if (draft.point !== draft.node) move(draft.node.id, draft.point)
  }
  return (node: Step) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      if (!e.isPrimary || e.button !== 0 || drag.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { node, id: e.pointerId, start: { x: e.clientX, y: e.clientY }, point: node }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const draft = drag.current
      if (!draft || draft.id !== e.pointerId) return
      const point = {
        x: Math.max(18, Math.round(node.x + (e.clientX - draft.start.x) / scale)),
        y: Math.max(18, Math.round(node.y + (e.clientY - draft.start.y) / scale)),
      }
      drag.current = { ...draft, point }
      paint(e.currentTarget, { ...node, ...point })
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => finish(e),
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => finish(e, true),
  })
}

function NodeBody({ node, run }: { node: Step; run?: Run }) {
  const Icon = icons[node.kind]
  const state = status(run, node.id)
  const State = state === "complete" ? CheckCircle2 : state === "error" ? CircleAlert : CircleDashed
  return (
    <>
      <span className="sa-row">
        <span className="sa-icon">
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
  const drag = useDrag({ ...props, graph: { ...graph, nodes }, move }, scale, vertical)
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
    const box = active.getBoundingClientRect(),
      clip = host.getBoundingClientRect()
    if (box.left < clip.left + 10 || box.right > clip.right - 10)
      host.scrollLeft += (box.left + box.right - clip.left - clip.right) / 2
    if (box.top < clip.top + 10 || box.bottom > clip.bottom - 10)
      host.scrollTop += (box.top + box.bottom - clip.top - clip.bottom) / 2
  }, [graph, selected.id, scale, space.w, space.h])
  return { viewport, nodes, w, h, scale, setZoom, marginLeft, marginTop, vertical, move, drag }
}

export function Canvas(props: Props) {
  const { graph, selected, choose, change, run, running } = props
  const [link, setLink] = useState<{ graph: Graph; id: string; error?: string }>()
  const source = link?.graph === graph && !running ? graph.nodes.find((n) => n.id === link.id) : undefined
  const { viewport, nodes, w, h, scale, setZoom, marginLeft, marginTop, vertical, move, drag } =
    useLayout(props)
  useEffect(() => {
    if (running) setLink(undefined)
  }, [running])
  function cancel() {
    viewport.current?.querySelector<HTMLButtonElement>('.sa-port[aria-pressed="true"]')?.focus()
    setLink(undefined)
  }
  function pick(id: string) {
    if (source) {
      const edge = { from: source.id, to: id }
      const error = connectionIssue(graph, edge)
      if (error) {
        setLink({ graph, id: source.id, error })
        return
      }
      change({ ...graph, edges: [...graph.edges, edge] })
      setLink(undefined)
    }
    choose(id)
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
      <div className="sa-viewport" dir="ltr" role="group" aria-label="Workflow canvas" ref={viewport}>
        <div
          className="sa-board"
          data-vertical={vertical}
          style={{ width: w, height: h, marginLeft, marginTop, zoom: scale }}
        >
          <svg width={w} height={h} aria-hidden="true">
            {graph.edges.map(({ from, to }) => {
              const a = nodes.find((n) => n.id === from)!,
                b = nodes.find((n) => n.id === to)!
              return (
                <path
                  key={from + "-" + to}
                  data-edge=""
                  d={curve(a, b, vertical)}
                  data-active={from === selected.id || to === selected.id}
                />
              )
            })}
          </svg>
          {nodes.map((node) => (
            <Card
              key={node.id}
              node={node}
              source={source}
              selected={selected}
              run={run}
              running={running}
              move={move}
              drag={drag}
              pick={pick}
              connect={() => (source?.id === node.id ? cancel() : setLink({ graph, id: node.id }))}
            />
          ))}
        </div>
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

type CardProps = Pick<Props, "selected" | "run" | "running" | "move"> & {
  node: Step
  source?: Step
  drag: ReturnType<typeof useDrag>
  pick: (id: string) => void
  connect: () => void
}
function Card({ node, source, selected, run, running, move, drag, pick, connect }: CardProps) {
  return (
    <div
      className="sa-node"
      data-kind={node.kind}
      data-active={node.id === selected.id}
      style={{ left: node.x, top: node.y, width, height }}
    >
      <button
        type="button"
        className="sa-card"
        aria-description={kinds[node.kind] + ", " + status(run, node.id) + ". Arrow keys move this node."}
        aria-pressed={node.id === selected.id}
        {...(!source && drag(node))}
        onKeyDown={(e) => {
          if (!Object.hasOwn(offsets, e.key) || source) return
          e.preventDefault()
          const [dx, dy] = offsets[e.key]
          move(node.id, { x: Math.max(18, node.x + dx), y: Math.max(18, node.y + dy) })
        }}
        onClick={() => pick(node.id)}
      >
        <NodeBody node={node} run={run} />
      </button>
      {node.kind !== "input" && <span className="sa-in" />}
      {node.kind !== "output" && (
        <button
          type="button"
          className="sa-port"
          disabled={running}
          title={"Connect from " + node.label}
          aria-label={"Connect from " + node.label}
          aria-pressed={source?.id === node.id}
          onClick={connect}
        >
          <ArrowUpRight size={14} />
        </button>
      )}
    </div>
  )
}
