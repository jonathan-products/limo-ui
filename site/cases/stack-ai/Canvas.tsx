import { Button, DropdownMenu, Popover, WorkflowSurface, type WorkflowPoint } from "@limo-ui/react"
import {
  CheckCircle2,
  CircleAlert,
  FileText,
  Keyboard,
  Maximize,
  Minus,
  Plus,
  Sparkles,
  TextCursorInput,
  X,
  Hand,
  MousePointer2,
  BoxSelect,
  Ellipsis,
  Copy,
  PanelRightOpen,
  AlignVerticalSpaceAround,
  AlignHorizontalSpaceAround,
  ArrowRight,
  ListChecks,
  Timer,
  LoaderCircle,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import { connectionIssue, kinds, status, tickMs, type Step, type Graph, type Run } from "./workflow"

import { useStackLocale } from "./locale"

export const icons = { input: TextCursorInput, model: Sparkles, output: FileText }
type Props = {
  graph: Graph
  selected: Step
  run?: Run
  running: boolean
  choose: (id: string) => void
  change: (graph: Graph) => void
  move: (id: string, point: WorkflowPoint) => void
  position: (graph: Graph) => void
  duplicate: () => void
  openEditor: () => void
}
function NodeBody({ node, run, count }: { node: Step; run?: Run; count: number }) {
  const { t, text, locale, step } = useStackLocale()
  const localized = step(node)
  const Icon = node.format === "checklist" ? ListChecks : icons[node.kind]
  const state = status(run, node.id)
  const State =
    state === "complete"
      ? CheckCircle2
      : state === "error"
        ? CircleAlert
        : state === "running"
          ? LoaderCircle
          : Timer
  const excerpt = run?.outputs[node.id] ?? localized.text
  const note =
    node.kind === "input"
      ? (locale === "zh-CN"
          ? [...new Intl.Segmenter(locale, { granularity: "word" }).segment(localized.text)].filter(
              (segment) => segment.isWordLike,
            ).length
          : localized.text.trim().split(/\s+/).filter(Boolean).length) + t(" words")
      : node.kind === "model"
        ? count + t(" inputs")
        : node.format === "checklist"
          ? t("Checklist")
          : t("Brief")
  return (
    <>
      <span className="sa-row sa-node-title">
        <span className="sa-icon" data-kind={node.kind}>
          <Icon size={17} />
        </span>
        <strong dir="auto">{localized.label || t("Untitled")}</strong>
      </span>
      <span
        aria-hidden="true"
        className="sa-excerpt"
        lang={run?.outputs[node.id] !== undefined ? run.locale : undefined}
      >
        {node.kind === "model" && excerpt.includes("{{input}}") ? (
          <>
            <span>{excerpt.split("{{input}}")[0]}</span>
            <code>{"{{input}}"}</code>
          </>
        ) : (
          excerpt
        )}
      </span>
      <span aria-hidden="true" className="sa-foot sa-row">
        <span>{text(kinds[node.kind])}</span>
        {state === "idle" ? (
          note
        ) : (
          <span className="sa-state" data-state={state}>
            <State size={12} />
            {state === "complete" ? tickMs + " ms" : text(state)}
          </span>
        )}
      </span>
    </>
  )
}

const pad = 1000
function layout(graph: Graph, vertical: boolean) {
  const width = vertical ? 170 : 220,
    height = vertical ? 128 : 140
  const nodes = graph.nodes.map((node) => ({
    ...node,
    x: pad + (vertical ? node.y * 0.82 : node.x * 1.1),
    y: pad + (vertical ? node.x * 0.72 : node.y),
  }))
  const x = Math.min(...nodes.map((n) => n.x)),
    y = Math.min(...nodes.map((n) => n.y))
  const w = Math.max(...nodes.map((n) => n.x)) + width,
    h = Math.max(...nodes.map((n) => n.y)) + height
  return { nodes, x, y, w, h, width, height, vertical }
}

function useView(graph: Graph, selected: Step) {
  const viewport = useRef<HTMLDivElement>(null)
  const [space, setSpace] = useState({ w: 900, h: 550 })
  const [zoom, setZoom] = useState<number>()
  const [fit, setFit] = useState(graph)
  const view = layout(graph, space.w < 665)
  const frame = layout(fit, view.vertical)
  const scale =
    zoom ??
    Math.max(
      0.05,
      Math.min((space.w - 34) / (frame.w - frame.x), (space.h - 40) / (frame.h - frame.y), 1.08),
    )
  const anchor = useRef<WorkflowPoint | null>(null)
  function zoomBy(delta: number) {
    const el = viewport.current!
    anchor.current = { x: (el.scrollLeft + space.w / 2) / scale, y: (el.scrollTop + space.h / 2) / scale }
    setZoom(Math.min(2, Math.max(0.4, scale + delta)))
  }
  function reset() {
    anchor.current = null
    setFit({ ...graph })
    setZoom(undefined)
  }
  useLayoutEffect(() => {
    const el = viewport.current!
    const resize = () => {
      if (el.clientWidth && el.clientHeight)
        setSpace((prev) =>
          prev.w === el.clientWidth && prev.h === el.clientHeight
            ? prev
            : { w: el.clientWidth, h: el.clientHeight },
        )
    }
    resize()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const el = viewport.current!
    const center = anchor.current ?? { x: (frame.x + frame.w) / 2, y: (frame.y + frame.h) / 2 }
    el.scrollLeft = center.x * scale - space.w / 2
    el.scrollTop = center.y * scale - space.h / 2
    anchor.current = null
  }, [fit, space.w, space.h, scale])
  useLayoutEffect(() => {
    const el = viewport.current!
    const card =
      el.querySelector<HTMLElement>(".sa-card:focus") ??
      el.querySelector<HTMLElement>('.sa-card[aria-pressed="true"]')
    if (!card) return
    const r = card.getBoundingClientRect(),
      v = el.getBoundingClientRect()
    if (r.left < v.left || r.right > v.right) el.scrollLeft += (r.left + r.right - v.left - v.right) / 2
    if (r.top < v.top || r.bottom > v.bottom) el.scrollTop += (r.top + r.bottom - v.top - v.bottom) / 2
  }, [selected.id, selected.x, selected.y])
  return { ...view, scale, viewport, zoomBy, reset }
}

type Tool = "select" | "pan" | "box"
type Gesture = { x: number; y: number; left: number; top: number; box: boolean; id: number }
function useSelection(props: Props, view: ReturnType<typeof useView>) {
  const [tool, setTool] = useState<Tool>("select")
  const [ids, select] = useState<string[]>([])
  const drag = useRef<Gesture | null>(null)
  const rect = useRef<HTMLDivElement>(null)
  const group = props.graph.nodes.filter((n) => ids.includes(n.id))
  useEffect(() => {
    if (!ids.length) return
    if (!ids.includes(props.selected.id)) select([])
    else if (group.length !== ids.length) select(group.map((node) => node.id))
  }, [ids, props.selected.id, group])
  function start(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return
    if (tool === "select" && (e.target as Element).closest(".limo-workflow-frame")) return
    const host = e.currentTarget
    host.focus({ preventScroll: true })
    host.setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      left: host.scrollLeft,
      top: host.scrollTop,
      box: tool === "box",
      id: e.pointerId,
    }
  }
  function update(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const host = e.currentTarget,
      dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.box) {
      host.scrollLeft = d.left - dx
      host.scrollTop = d.top - dy
      return
    }
    const v = host.getBoundingClientRect()
    const x = d.left - v.left + Math.min(e.clientX, d.x),
      y = d.top - v.top + Math.min(e.clientY, d.y)
    const w = Math.abs(dx),
      h = Math.abs(dy)
    Object.assign(rect.current!.style, {
      display: "block",
      left: x + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
    })
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (d.box) {
      const box = rect.current!.getBoundingClientRect()
      const cards = e.currentTarget.querySelectorAll(".sa-card")
      const hits = view.nodes.filter((_, i) => {
        const c = cards[i].getBoundingClientRect()
        return c.left < box.right && c.right > box.left && c.top < box.bottom && c.bottom > box.top
      })
      if (hits.length) props.choose(hits[0].id)
      select(hits.map((n) => n.id))
      setTool("select")
    }
    drag.current = null
    rect.current!.style.display = "none"
  }
  function cancel() {
    const host = view.viewport.current
    const d = drag.current
    if (d && host) {
      host.scrollLeft = d.left
      host.scrollTop = d.top
      if (host.hasPointerCapture(d.id)) host.releasePointerCapture(d.id)
    }
    drag.current = null
    rect.current!.style.display = "none"
  }
  function arrange(row: boolean) {
    const x = Math.min(...group.map((n) => n.x)),
      y = Math.min(...group.map((n) => n.y))
    const horizontal = row !== view.vertical
    const free = props.graph.nodes.filter((node) => !group.includes(node))
    const shift = (offset: number): number =>
      group.some((_, i) =>
        free.some(
          (n) =>
            Math.abs(n.x - x - (horizontal ? i * 280 : offset)) < 230 &&
            Math.abs(n.y - y - (horizontal ? offset : i * 246)) < 220,
        ),
      )
        ? shift(offset + 248)
        : offset
    const offset = shift(0)
    const nodes = props.graph.nodes.map((node) => {
      const index = group.indexOf(node)
      return index < 0
        ? node
        : {
            ...node,
            x: x + (horizontal ? index * 280 : offset),
            y: y + (horizontal ? offset : index * 246),
          }
    })
    props.position({ ...props.graph, nodes })
    select([])
  }
  function extend(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" || !e.shiftKey || !(e.target as Element).matches(".sa-card")) return
    e.preventDefault()
    const index = [...e.currentTarget.querySelectorAll(".sa-card")].indexOf(e.target as Element)
    const id = view.nodes[index].id
    const current = group.length ? group.map((node) => node.id) : [props.selected.id]
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    if (next.length && !next.includes(props.selected.id)) props.choose(next[0])
    select(next)
  }
  const handlers = {
    onPointerDown: start,
    onPointerMove: update,
    onPointerUp: finish,
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
  }
  return { group, tool, setTool, select, arrange, handlers, rect, cancel, extend }
}

function SelectionBar({ selection, props }: { selection: ReturnType<typeof useSelection>; props: Props }) {
  const { t, step } = useStackLocale()
  const { tool, setTool, group, arrange, select } = selection
  const { selected, duplicate, openEditor, running } = props
  const Icon = icons[selected.kind]
  return (
    <div className="sa-tools sa-row">
      <div className="sa-cluster sa-row">
        {(
          [
            ["select", "Select nodes", MousePointer2],
            ["pan", "Pan canvas", Hand],
            ["box", "Box select", BoxSelect],
          ] as const
        ).map(([id, label, Glyph]) => (
          <Button
            size="sm"
            variant="ghost"
            key={id}
            iconOnly
            title={t(label)}
            aria-label={t(label)}
            aria-pressed={tool === id}
            onClick={() => {
              setTool(id)
              select([])
            }}
          >
            <Glyph size={16} />
          </Button>
        ))}
      </div>
      {group.length > 1 ? (
        <div className="sa-cluster sa-row">
          <b role="status">
            {group.length}
            {t(" selected")}
          </b>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title={t("Arrange in row")}
            aria-label={t("Arrange in row")}
            disabled={running}
            onClick={() => arrange(true)}
          >
            <AlignHorizontalSpaceAround size={15} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title={t("Arrange in column")}
            aria-label={t("Arrange in column")}
            disabled={running}
            onClick={() => arrange(false)}
          >
            <AlignVerticalSpaceAround size={15} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={t("Clear selection")}
            onClick={() => select([])}
          >
            <X size={15} />
          </Button>
        </div>
      ) : (
        <div className="sa-cluster sa-row sa-selection" data-kind={selected.kind}>
          <Icon size={15} />
          <strong>{step(selected).label || t("Untitled")}</strong>
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="ghost" iconOnly size="sm" aria-label={t("Node actions")}>
                <Ellipsis size={16} />
              </Button>
            }
            items={[
              {
                id: "edit",
                label: t("Configure node"),
                icon: <PanelRightOpen size={15} />,
                onSelect: openEditor,
              },
              {
                id: "duplicate",
                label: t("Duplicate node"),
                icon: <Copy size={15} />,
                disabled: running,
                onSelect: duplicate,
              },
            ]}
          />
        </div>
      )}
    </div>
  )
}

// Delegate only port drags. WorkflowSurface still owns taps, keyboard links and card movement.
function useWire(view: ReturnType<typeof useView>, connect: (from: string, to: string) => void) {
  const path = useRef<SVGPathElement>(null)
  const draft = useRef<{ from: string; pointer: number; x: number; y: number } | null>(null)
  const suppress = useRef(false)
  const destination = useRef<Element | null>(null)
  function targetAt(e: PointerEvent<HTMLDivElement>) {
    const frame = document.elementFromPoint?.(e.clientX, e.clientY)?.closest(".limo-workflow-frame")
    return frame && e.currentTarget.contains(frame) ? frame : null
  }
  function highlight(frame: Element | null) {
    if (frame === destination.current) return
    destination.current?.removeAttribute("data-drop")
    frame?.setAttribute("data-drop", "")
    destination.current = frame
  }
  function reset() {
    highlight(null)
    draft.current = null
    path.current?.removeAttribute("d")
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    suppress.current = false
    const port = (e.target as Element).closest<HTMLButtonElement>(".limo-workflow-port")
    if (!port || port.disabled || e.button !== 0 || !e.isPrimary) return
    const index = [...e.currentTarget.querySelectorAll(".limo-workflow-frame")].indexOf(port.parentElement!)
    const rect = port.getBoundingClientRect()
    port.setPointerCapture(e.pointerId)
    draft.current = {
      from: view.nodes[index].id,
      pointer: e.pointerId,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = draft.current
    if (!d || d.pointer !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return
    // Pointer capture keeps :hover on the source. Hit-test the destination in viewport coordinates.
    const frame = targetAt(e)
    highlight(frame)
    const inlet = frame?.querySelector(".limo-workflow-inlet")?.getBoundingClientRect()
    const v = e.currentTarget.getBoundingClientRect()
    const x = d.x - v.left,
      y = d.y - v.top,
      tx = (inlet ? inlet.left + inlet.width / 2 : e.clientX) - v.left,
      ty = (inlet ? inlet.top + inlet.height / 2 : e.clientY) - v.top
    const curve = view.vertical ? `${x} ${y + 45} ${tx} ${ty - 45}` : `${x + 45} ${y} ${tx - 45} ${ty}`
    path.current?.setAttribute("d", `M${x} ${y} C${curve} ${tx} ${ty}`)
    suppress.current = true
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const d = draft.current
    if (!d || d.pointer !== e.pointerId) return
    reset()
    if (!suppress.current) return
    const frame = targetAt(e)
    if (!frame) return
    const i = [...e.currentTarget.querySelectorAll(".limo-workflow-frame")].indexOf(frame)
    if (i >= 0) connect(d.from, view.nodes[i].id)
  }
  return {
    path,
    reset,
    events: {
      onPointerDownCapture: start,
      onPointerMoveCapture: move,
      onPointerUpCapture: finish,
      onLostPointerCapture: reset,
      onClickCapture: (e: React.MouseEvent) => {
        if (suppress.current && e.detail) e.stopPropagation()
        suppress.current = false
      },
    },
  }
}

export function Canvas(props: Props) {
  const { t, text, step } = useStackLocale()
  const { graph, selected, choose, change, run, running } = props
  const [link, setLink] = useState<{ graph: Graph; id: string; error?: string }>()
  const source = link?.graph === graph && !running ? graph.nodes.find((n) => n.id === link.id) : undefined
  const view = useView(graph, selected)
  const { viewport, nodes, w, h, scale, vertical, width, height } = view
  const selection = useSelection(props, view)
  const wire = useWire(view, connect)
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
    props.openEditor()
  }
  function move(id: string, { x, y }: WorkflowPoint) {
    const point = vertical
      ? { x: (y - pad) / 0.72, y: (x - pad) / 0.82 }
      : { x: (x - pad) / 1.1, y: y - pad }
    props.move(id, { x: Math.max(-840, point.x), y: Math.max(-920, point.y) })
  }
  return (
    <div
      className="sa-canvas"
      data-tool={selection.tool}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return
        wire.reset()
        if (source) cancel()
        selection.cancel()
        selection.select([])
        selection.setTool("select")
      }}
    >
      {source ? (
        <div className="sa-link sa-row" role="status">
          <Button
            variant="secondary"
            size="sm"
            iconOnly
            aria-label={t("Cancel connection")}
            onClick={cancel}
          >
            <X size={15} />
          </Button>
          <ArrowRight size={15} />
          <span>
            {link?.error ? text(link.error) : t("Choose a destination for ") + step(source).label}
          </span>
        </div>
      ) : (
        <SelectionBar props={props} selection={selection} />
      )}
      <div className="sa-plane" {...wire.events}>
        <div
          className="sa-viewport"
          tabIndex={-1}
          dir="ltr"
          ref={viewport}
          {...selection.handlers}
          onKeyDown={source ? undefined : selection.extend}
        >
          <WorkflowSurface
            label={t("Workflow canvas")}
            style={{ width: w + pad, height: h + pad, zoom: scale }}
            nodeSize={{ width, height }}
            orientation={vertical ? "vertical" : "horizontal"}
            nodes={nodes.map((node) => ({
              ...node,
              label: step(node).label || t("Untitled"),
              description:
                text(kinds[node.kind]) +
                ", " +
                text(status(run, node.id)) +
                t(". Arrow keys move this node. Shift+Enter toggles group selection.") +
                (selection.group.some((n) => n.id === node.id) ? t(" In group.") : ""),
              content: (
                <NodeBody
                  node={node}
                  run={run}
                  count={graph.edges.filter((e) => e.to === node.id).length}
                />
              ),
              className:
                "sa-card sa-kind-" +
                node.kind +
                (selection.group.length > 1 && selection.group.some((n) => n.id === node.id)
                  ? " sa-group"
                  : ""),
              input: node.kind !== "input",
              output: node.kind !== "output",
            }))}
            edges={graph.edges}
            selectedId={selected.id}
            sourceId={source?.id}
            onNodeMove={move}
            onSelect={(id) => {
              selection.select([])
              choose(id)
            }}
            onSourceChange={
              running
                ? undefined
                : (id) => {
                    selection.select([])
                    setLink(id === undefined ? undefined : { graph, id })
                  }
            }
            onConnect={connect}
          />
          <div ref={selection.rect} className="sa-box" />
        </div>
        <svg className="sa-wire" aria-hidden="true">
          <path ref={wire.path} />
        </svg>
      </div>
      <CanvasTools {...view} />
    </div>
  )
}
function CanvasTools({ scale, zoomBy, reset }: ReturnType<typeof useView>) {
  const { t } = useStackLocale()
  return (
    <div className="sa-tools sa-row">
      <div className="sa-cluster sa-row sa-zoom">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={t("Zoom out")}
          disabled={scale <= 0.4}
          onClick={() => zoomBy(-0.1)}
        >
          <Minus size={15} />
        </Button>
        <b>{Math.round(scale * 100)}%</b>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={t("Zoom in")}
          disabled={scale >= 2}
          onClick={() => zoomBy(0.1)}
        >
          <Plus size={15} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={t("Reset zoom")}
          title={t("Fit workflow")}
          onClick={reset}
        >
          <Maximize size={15} />
        </Button>
      </div>
      <Popover
        title={t("Canvas controls")}
        trigger={
          <Button size="sm" variant="secondary" aria-label={t("Canvas controls")} iconOnly>
            <Keyboard size={17} />
          </Button>
        }
        side="top"
        align="end"
      >
        {t(
          "Drag the background to pan. Move a node with arrow keys. Drag from a port to a card, or select the port and then the destination. Escape cancels. Use Box select or Shift+Enter to group nodes for alignment.",
        )}
      </Popover>
    </div>
  )
}
