"use client"

import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ArrowUpRight } from "lucide-react"
import {
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import type { WorkflowEdge, WorkflowNode, WorkflowPoint } from "./workflow.js"

/** Positions use unscaled CSS pixels from the top left, with a minimum of 18 pixels per axis. Use stable, unique ids. */
export interface WorkflowSurfaceNode extends WorkflowNode {
  /** Non-interactive contents inside the button. Include visible or visually hidden label text. */
  content?: ReactNode
  description?: string
  className?: string
  /** Hide the inlet with false. The host still receives destination clicks for validation. */
  input?: boolean
  /** Hide the outgoing port and prevent this node from starting connections with false. */
  output?: boolean
}

type Size = { width: number; height: number }
export interface WorkflowSurfaceProps {
  nodes: readonly WorkflowSurfaceNode[]
  edges: readonly WorkflowEdge[]
  label?: string
  nodeSize?: Size
  /** Moves the ports to the top and bottom. Coordinates remain under application control. */
  orientation?: "horizontal" | "vertical"
  selectedId?: string
  onSelect?: (id: string) => void
  onNodeMove?: (id: string, position: WorkflowPoint) => void
  /** The host owns the pending connection and can retain it after a rejected destination. */
  sourceId?: string
  onSourceChange?: (id: string | undefined) => void
  onConnect?: (from: string, to: string) => void
  className?: string
  style?: CSSProperties
}

type SurfaceMessages = { surface: string; connectFrom: (label: string) => string }
const surfaceMessages = {
  en: { surface: "Workflow surface", connectFrom: (label: string) => "Connect from " + label },
  "zh-CN": { surface: "工作流画布", connectFrom: (label: string) => "从 " + label + " 连接" },
} satisfies Record<LimoLocale, SurfaceMessages>

const directions: Record<string, WorkflowPoint> = {
  ArrowLeft: { x: -16, y: 0 },
  ArrowRight: { x: 16, y: 0 },
  ArrowUp: { x: 0, y: -16 },
  ArrowDown: { x: 0, y: 16 },
}
const coordinate = (value: number) => (Number.isFinite(value) ? Math.max(18, value) : 18)
const dimension = (value: number, fallback: number) =>
  Number.isFinite(value) && value > 0 ? value : fallback

function curve(start: WorkflowPoint, end: WorkflowPoint, size: Size, vertical: boolean) {
  if (vertical) {
    const x = start.x + size.width / 2
    const y = start.y + size.height
    const tx = end.x + size.width / 2
    const bend = Math.max(26, Math.abs(end.y - y) / 2)
    return `M${x},${y} C${x},${y + bend} ${tx},${end.y - bend} ${tx},${end.y}`
  }
  const x = start.x + size.width
  const y = start.y + size.height / 2
  const ty = end.y + size.height / 2
  const bend = Math.max(36, Math.abs(end.x - x) / 2)
  return `M${x},${y} C${x + bend},${y} ${end.x - bend},${ty} ${end.x},${ty}`
}

type Link = { start: WorkflowSurfaceNode; end: WorkflowSurfaceNode }
interface Drag {
  button: HTMLButtonElement
  pointerId: number
  origin: WorkflowSurfaceNode
  point: WorkflowPoint
  start: WorkflowPoint
  scale: number
}

function useGesture(
  size: Size,
  vertical: boolean,
  links: Link[],
  nodes: WorkflowSurfaceNode[],
  move?: WorkflowSurfaceProps["onNodeMove"],
) {
  const drag = useRef<Drag | null>(null)
  // Paint only a transient drag preview. Restore the controlled geometry before notifying the host.
  function paint(button: HTMLButtonElement, id: string, point: WorkflowPoint) {
    const frame = button.parentElement!
    frame.style.left = point.x + "px"
    frame.style.top = point.y + "px"
    frame.parentElement!.querySelectorAll(":scope > svg > path[data-edge]").forEach((path, index) => {
      const { start, end } = links[index]
      if (start.id === id || end.id === id)
        path.setAttribute(
          "d",
          curve(start.id === id ? point : start, end.id === id ? point : end, size, vertical),
        )
    })
  }
  function cancel() {
    const draft = drag.current
    if (!draft) return false
    drag.current = null
    const node = nodes.find((n) => n.id === draft.origin.id)
    if (node && draft.button.isConnected) paint(draft.button, node.id, node)
    return true
  }
  useEffect(() => {
    const draft = drag.current
    if (!draft) return
    const node = nodes.find((n) => n.id === draft.origin.id)
    if (!move || !node || node.x !== draft.origin.x || node.y !== draft.origin.y) cancel()
    else paint(draft.button, node.id, draft.point)
  })
  function finish(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const draft = drag.current
    if (!draft || draft.pointerId !== event.pointerId) return
    cancel()
    const { origin, point } = draft
    if (commit && (point.x !== origin.x || point.y !== origin.y)) move?.(origin.id, point)
  }
  function start(event: PointerEvent<HTMLButtonElement>, node: WorkflowSurfaceNode) {
    if (!move || !event.isPrimary || event.button !== 0 || drag.current) return
    const scale = event.currentTarget.getBoundingClientRect().width / size.width || 1
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      button: event.currentTarget,
      origin: node,
      start: { x: event.clientX, y: event.clientY },
      point: node,
      pointerId: event.pointerId,
      scale,
    }
  }
  function update(event: PointerEvent<HTMLButtonElement>) {
    const draft = drag.current
    if (!draft || event.pointerId !== draft.pointerId) return
    const { origin, start, scale } = draft
    const point = {
      x: coordinate(Math.round(origin.x + (event.clientX - start.x) / scale)),
      y: coordinate(Math.round(origin.y + (event.clientY - start.y) / scale)),
    }
    drag.current = { ...draft, point }
    paint(event.currentTarget, origin.id, point)
  }
  return { start, update, finish, cancel }
}

function handleArrow(
  event: KeyboardEvent<HTMLButtonElement>,
  node: WorkflowSurfaceNode,
  move?: WorkflowSurfaceProps["onNodeMove"],
) {
  if (!move || !Object.hasOwn(directions, event.key)) return
  event.preventDefault()
  const offset = directions[event.key]
  const button = event.currentTarget
  move(node.id, { x: coordinate(node.x + offset.x), y: coordinate(node.y + offset.y) })
  requestAnimationFrame(() => {
    if (button === button.ownerDocument.activeElement)
      button.scrollIntoView({ block: "nearest", inline: "nearest" })
  })
}

function getLayout({ nodes, edges, nodeSize }: WorkflowSurfaceProps) {
  const size = {
    width: dimension(nodeSize?.width ?? 120, 120),
    height: dimension(nodeSize?.height ?? 60, 60),
  }
  const cards = nodes.map((node) => ({ ...node, x: coordinate(node.x), y: coordinate(node.y) }))
  const byId = new Map(cards.map((node) => [node.id, node]))
  const links = edges.flatMap(({ from, to }) => {
    const start = byId.get(from)
    const end = byId.get(to)
    return start && end ? [{ start, end }] : []
  })
  const width = Math.max(0, ...cards.map((node) => node.x + size.width + 24))
  const height = Math.max(0, ...cards.map((node) => node.y + size.height + 24))
  return { size, cards, links, width, height }
}

/** Controlled editing plane. Place in a scrollable parent and use style.zoom for a scaled view. */
export function WorkflowSurface(props: WorkflowSurfaceProps) {
  const { locale } = useLimoLocale()
  const messages = surfaceMessages[locale]
  const { size, cards, links, width, height } = getLayout(props)
  const { selectedId, onSelect, onConnect, onSourceChange } = props
  const vertical = props.orientation === "vertical"
  const source =
    onConnect && onSourceChange && cards.find((node) => node.id === props.sourceId && node.output !== false)
  const move = source ? undefined : props.onNodeMove
  const gesture = useGesture(size, vertical, links, cards, move)
  return (
    <div
      role="group"
      aria-label={props.label ?? messages.surface}
      className={clsx("limo-workflow-surface", props.className)}
      data-vertical={vertical || undefined}
      style={{ width, height, ...props.style }}
      dir="ltr"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        if (gesture.cancel()) {
          event.stopPropagation()
          return
        }
        if (!source) return
        event.stopPropagation()
        event.currentTarget
          .querySelector<HTMLButtonElement>('.limo-workflow-port[aria-pressed="true"]')
          ?.focus()
        onSourceChange?.(undefined)
      }}
    >
      <svg width="100%" height="100%" aria-hidden="true">
        {links.map(({ start, end }, index) => (
          <path
            key={index}
            data-edge=""
            d={curve(start, end, size, vertical)}
            data-active={start.id === selectedId || end.id === selectedId || undefined}
          />
        ))}
      </svg>
      {cards.map((node) => {
        const selected = selectedId === node.id
        const armed = source?.id === node.id
        const outgoing = links.filter((link) => link.start.id === node.id).map((link) => link.end.label)
        return (
          <div
            key={node.id}
            className="limo-workflow-frame"
            style={{ left: node.x, top: node.y, ...size }}
            data-active={selected || undefined}
          >
            <button
              type="button"
              className={clsx("limo-workflow-card", node.className)}
              aria-description={
                [node.description, outgoing.length && "→ " + outgoing.join(", ")]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-pressed={selected}
              data-movable={!!move || undefined}
              onPointerDown={(event) => gesture.start(event, node)}
              onPointerMove={gesture.update}
              onPointerUp={(event) => gesture.finish(event, true)}
              onPointerCancel={(event) => gesture.finish(event, false)}
              onLostPointerCapture={(event) => gesture.finish(event, false)}
              onKeyDown={(event) => handleArrow(event, node, move)}
              onClick={() => (source ? onConnect?.(source.id, node.id) : onSelect?.(node.id))}
            >
              {node.content ?? node.label}
            </button>
            {node.input !== false && <span aria-hidden className="limo-workflow-inlet" />}
            {node.output !== false && onConnect && (
              <button
                type="button"
                className="limo-workflow-port"
                disabled={!onSourceChange}
                aria-label={messages.connectFrom(node.label)}
                title={messages.connectFrom(node.label)}
                aria-pressed={armed}
                onClick={() => onSourceChange?.(armed ? undefined : node.id)}
              >
                <ArrowUpRight size={14} aria-hidden />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
