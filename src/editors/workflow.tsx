"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { Button } from "../controls/actions.js"

const en = {
  canvas: "Workflow canvas",
  connectTo: "Connect to",
  choose: "Choose a node",
  connect: "Connect nodes",
  connections: "Workflow connections",
}
const messages = {
  en,
  "zh-CN": {
    canvas: "工作流画布",
    connectTo: "连接至",
    choose: "选择节点",
    connect: "连接节点",
    connections: "工作流连接",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface WorkflowPoint {
  x: number
  y: number
}

export interface WorkflowNode extends WorkflowPoint {
  id: string
  label: string
}

export interface WorkflowEdge {
  from: string
  to: string
}

export interface WorkflowCanvasProps {
  nodes: readonly WorkflowNode[]
  edges: readonly WorkflowEdge[]
  onNodeMove?: (id: string, position: WorkflowPoint) => void
  onConnect?: (from: string, to: string) => void
}

const directions: Record<string, WorkflowPoint> = {
  ArrowLeft: { x: -5, y: 0 },
  ArrowRight: { x: 5, y: 0 },
  ArrowUp: { x: 0, y: -5 },
  ArrowDown: { x: 0, y: 5 },
}

function position(x: number, y: number): WorkflowPoint {
  const axis = (value: number) => (Number.isFinite(value) ? Math.max(12, Math.min(88, value)) : 50)
  return { x: axis(x), y: axis(y) }
}

interface Drag {
  id: string
  pointerId: number
  origin: WorkflowPoint
  point: WorkflowPoint
  start: WorkflowPoint
}

export function WorkflowCanvas({ nodes, edges, onNodeMove, onConnect }: WorkflowCanvasProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const surface = useRef<HTMLDivElement>(null)
  const moving = useRef<Drag | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [target, setTarget] = useState("")
  const targetId = useId()
  const points = new Map(
    nodes.map((node) => [node.id, drag?.id === node.id ? drag.point : position(node.x, node.y)]),
  )
  const source = nodes.find((node) => node.id === selected)
  const targets = source
    ? nodes.filter(
        (node) =>
          node.id !== source.id && !edges.some((edge) => edge.from === source.id && edge.to === node.id),
      )
    : []

  function start(event: PointerEvent<HTMLButtonElement>, id: string, point: WorkflowPoint) {
    if (!onNodeMove || event.button !== 0 || moving.current || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const draft = {
      id,
      pointerId: event.pointerId,
      point,
      origin: point,
      start: { x: event.clientX, y: event.clientY },
    }
    moving.current = draft
    setDrag(draft)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const draft = moving.current
    const box = surface.current?.getBoundingClientRect()
    if (!draft || draft.pointerId !== event.pointerId || !box?.width || !box.height) return
    const x = draft.origin.x + ((event.clientX - draft.start.x) / box.width) * 100
    const y = draft.origin.y + ((event.clientY - draft.start.y) / box.height) * 100
    const next = { ...draft, point: position(x, y) }
    moving.current = next
    setDrag(next)
  }

  function finish(event: PointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const draft = moving.current
    if (!draft || draft.pointerId !== event.pointerId) return
    moving.current = null
    setDrag(null)
    if (!cancelled && (draft.point.x !== draft.origin.x || draft.point.y !== draft.origin.y))
      onNodeMove?.(draft.id, draft.point)
  }

  function keyboardMove(event: KeyboardEvent<HTMLButtonElement>, id: string, point: WorkflowPoint) {
    if (!onNodeMove || !Object.hasOwn(directions, event.key)) return
    event.preventDefault()
    const offset = directions[event.key]
    onNodeMove(id, position(point.x + offset.x, point.y + offset.y))
  }

  const editor = (
    <div className="limo-editor-stack">
      <div className="limo-workflow-canvas" role="group" aria-label={copy.canvas} ref={surface}>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {edges.map(({ from, to }, index) => {
            const start = points.get(from)
            const end = points.get(to)
            if (!start || !end) return null
            return (
              <line
                key={index}
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                data-active={selected === from || selected === to || undefined}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
        </svg>
        {nodes.map((node) => {
          const point = points.get(node.id)!
          return (
            <Button
              key={node.id}
              className="limo-workflow-node"
              variant={selected === node.id ? "accent" : "secondary"}
              size="sm"
              aria-pressed={selected === node.id}
              style={{ left: point.x + "%", top: point.y + "%" }}
              onPointerDown={(event) => start(event, node.id, point)}
              onPointerMove={move}
              onPointerUp={(event) => finish(event, false)}
              onPointerCancel={(event) => finish(event, true)}
              onLostPointerCapture={(event) => finish(event, true)}
              onKeyDown={(event) => keyboardMove(event, node.id, point)}
              onClick={() => {
                setSelected(node.id)
                setTarget("")
              }}
            >
              {node.label}
            </Button>
          )
        })}
      </div>
      {source && onConnect && targets.length > 0 && (
        <div className="limo-editor-actions">
          <label htmlFor={targetId}>{copy.connectTo}</label>
          <select id={targetId} value={target} onChange={(event) => setTarget(event.currentTarget.value)}>
            <option value="">{copy.choose}</option>
            {targets.map((node) => (
              <option key={node.id} value={node.id}>
                {node.label}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={!targets.some(({ id }) => id === target)}
            onClick={() => {
              onConnect(source.id, target)
              setTarget("")
            }}
          >
            {copy.connect}
          </Button>
        </div>
      )}
      {edges.length > 0 && (
        <ul className="limo-workflow-links" aria-label={copy.connections}>
          {edges.map(({ from, to }, index) => {
            const start = nodes.find((node) => node.id === from)
            const end = nodes.find((node) => node.id === to)
            return start && end ? (
              <li key={index}>
                {start.label} → {end.label}
              </li>
            ) : null
          })}
        </ul>
      )}
    </div>
  )
  return <AdaptiveHeight>{editor}</AdaptiveHeight>
}
