"use client"

import { clsx } from "clsx"
import {
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"

export interface ResizablePanelsProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  primary: ReactNode
  secondary: ReactNode
  label: string
  orientation?: "horizontal" | "vertical"
  size?: number
  defaultSize?: number
  min?: number
  max?: number
  onSizeChange?: (percentage: number) => void
}

type Drag = {
  id: number
  start: number
  initial: number
  axisSize: number
  direction: number
  currentSize: number
}

function bounded(value: number, min: number, max: number, fallback: number) {
  return Math.round(Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback)))
}

export function ResizablePanels({
  primary,
  secondary,
  label,
  orientation = "horizontal",
  size,
  defaultSize = 50,
  min = 15,
  max = 85,
  onSizeChange,
  className,
  style,
  ...props
}: ResizablePanelsProps) {
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const primaryId = useId()
  const [localSize, setLocalSize] = useState(defaultSize)
  const [resizing, setResizing] = useState(false)
  const minimum = bounded(min, 0, 100, 15)
  const maximum = bounded(max, minimum, 100, 85)
  const percentage = bounded(size ?? localSize, minimum, maximum, 50)
  const vertical = orientation === "vertical"

  function apply(candidate: number, from = percentage) {
    const next = bounded(candidate, minimum, maximum, percentage)
    if (next === from) return
    if (size === undefined) setLocalSize(next)
    onSizeChange?.(next)
  }

  function axis(event: PointerEvent<HTMLDivElement>) {
    return vertical ? event.clientY : event.clientX
  }

  function direction() {
    return !vertical && root.current && getComputedStyle(root.current).direction === "rtl" ? -1 : 1
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current || !root.current) return
    const bounds = root.current.getBoundingClientRect()
    const handle = event.currentTarget.getBoundingClientRect()
    const axisSize = vertical ? bounds.height - handle.height : bounds.width - handle.width
    if (!(axisSize > 0)) return
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      start: axis(event),
      initial: percentage,
      axisSize,
      direction: direction(),
      currentSize: percentage,
    }
    setResizing(true)
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    if (active?.id !== event.pointerId) return
    const delta = (100 * active.direction * (axis(event) - active.start)) / active.axisSize
    const next = bounded(active.initial + delta, minimum, maximum, percentage)
    drag.current = { ...active, currentSize: next }
    apply(next, active.currentSize)
  }

  function finish(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const active = drag.current
    if (active?.id !== event.pointerId) return
    drag.current = null
    setResizing(false)
    if (event.currentTarget.hasPointerCapture(active.id))
      event.currentTarget.releasePointerCapture(active.id)
    if (cancel) apply(active.initial, active.currentSize)
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const backward = vertical ? "ArrowUp" : "ArrowLeft"
    const forward = vertical ? "ArrowDown" : "ArrowRight"
    const step = event.shiftKey ? 10 : 5
    const values: Record<string, number> = {
      Home: minimum,
      End: maximum,
      [backward]: percentage - step * direction(),
      [forward]: percentage + step * direction(),
    }
    if (!Object.hasOwn(values, event.key)) return
    event.preventDefault()
    apply(values[event.key])
  }

  return (
    <div
      {...props}
      ref={root}
      data-orientation={orientation}
      data-resizing={resizing ? "" : undefined}
      className={clsx("limo-resizable-panels", className)}
      style={{ "--limo-primary-size": percentage / 100, ...style } as CSSProperties}
    >
      <div className="limo-resizable-pane" id={primaryId}>
        {primary}
      </div>
      <div
        role="separator"
        aria-label={label}
        aria-controls={primaryId}
        aria-orientation={vertical ? "horizontal" : "vertical"}
        aria-valuemin={minimum}
        aria-valuemax={maximum}
        aria-valuenow={percentage}
        tabIndex={0}
        className="limo-resize-handle"
        onKeyDown={keyboard}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={(event) => finish(event)}
        onPointerCancel={(event) => finish(event, true)}
        onLostPointerCapture={(event) => finish(event, true)}
      />
      <div className="limo-resizable-pane">{secondary}</div>
    </div>
  )
}
