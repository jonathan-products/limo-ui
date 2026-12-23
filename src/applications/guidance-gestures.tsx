"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Button } from "../controls/actions.js"
import { Alert } from "../controls/status.js"

const en = {
  "Refreshable content": "Refreshable content",
  Refresh: "Refresh",
  "Refreshing…": "Refreshing…",
  "Refreshed.": "Refreshed.",
  "Could not refresh. Try again.": "Could not refresh. Try again.",
  "Release to refresh": "Release to refresh",
  "Pull to refresh": "Pull to refresh",
  Actions: "Actions",
}
const gestureCopy = {
  en,
  "zh-CN": {
    "Refreshable content": "可刷新的内容",
    Refresh: "刷新",
    "Refreshing…": "正在刷新…",
    "Refreshed.": "已刷新。",
    "Could not refresh. Try again.": "无法刷新，请重试。",
    "Release to refresh": "松开以刷新",
    "Pull to refresh": "下拉刷新",
    Actions: "操作",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function useGestureCopy() {
  const { locale } = useLimoLocale()
  return { locale, t: (key: keyof typeof en) => gestureCopy[locale][key] }
}

interface TouchGesture {
  start: (event: TouchEvent) => boolean
  move: (x: number, y: number, active: boolean) => boolean
  end: (cancelled: boolean) => void
}

function useTouchGesture(ref: RefObject<HTMLElement | null>, gesture: TouchGesture) {
  const latest = useRef(gesture)
  useEffect(() => {
    latest.current = gesture
  }, [gesture])
  useEffect(() => {
    const surface = ref.current
    if (!surface) return
    let origin: { id: number; x: number; y: number } | undefined
    let active = false

    function finish(cancelled: boolean) {
      if (active) latest.current.end(cancelled)
      origin = undefined
      active = false
    }

    function start(event: TouchEvent) {
      finish(true)
      if (event.touches.length !== 1 || !latest.current.start(event)) return
      const point = event.touches[0]
      origin = { id: point.identifier, x: point.clientX, y: point.clientY }
    }

    function move(event: TouchEvent) {
      if (!origin) return
      const point = event.touches[0]
      if (event.touches.length !== 1 || point.identifier !== origin.id) {
        finish(true)
        return
      }
      const x = point.clientX - origin.x
      const y = point.clientY - origin.y
      if (!active && Math.max(Math.abs(x), Math.abs(y)) < 8) return
      if (latest.current.move(x, y, active)) {
        active = true
        if (event.cancelable) event.preventDefault()
      } else {
        finish(true)
      }
    }

    const release = () => finish(false)
    const cancel = () => finish(true)
    surface.addEventListener("touchstart", start, { passive: true })
    surface.addEventListener("touchmove", move, { passive: false })
    surface.addEventListener("touchend", release)
    surface.addEventListener("touchcancel", cancel)
    return () => {
      surface.removeEventListener("touchstart", start)
      surface.removeEventListener("touchmove", move)
      surface.removeEventListener("touchend", release)
      surface.removeEventListener("touchcancel", cancel)
    }
  }, [ref])
}

function hasInteractiveTarget(event: TouchEvent) {
  return (
    event.target instanceof Element &&
    Boolean(event.target.closest('a, button, input, select, textarea, [contenteditable="true"]'))
  )
}

export interface PullToRefreshProps {
  children: ReactNode
  onRefresh: () => void | Promise<void>
  label?: string
  refreshLabel?: ReactNode
  threshold?: number
  disabled?: boolean
}

export function PullToRefresh({
  children,
  onRefresh,
  label,
  refreshLabel,
  threshold = 72,
  disabled,
}: PullToRefreshProps) {
  const { t } = useGestureCopy()
  const surface = useRef<HTMLDivElement>(null)
  const pull = useRef(0)
  const lock = useRef(false)
  const [distance, setDistance] = useState(0)
  const [state, setState] = useState<"idle" | "pending" | "error" | "success">("idle")
  const limit = Math.max(24, Number.isFinite(threshold) ? threshold : 72)

  async function refresh() {
    if (disabled || lock.current) return
    lock.current = true
    setState("pending")
    try {
      await onRefresh()
      setState("success")
    } catch {
      setState("error")
    } finally {
      lock.current = false
    }
  }

  useTouchGesture(surface, {
    start: (event) =>
      !disabled && !lock.current && (surface.current?.scrollTop ?? 0) <= 0 && !hasInteractiveTarget(event),
    move: (x, y, active) => {
      if (!active && (y <= 0 || y <= Math.abs(x))) return false
      pull.current = Math.max(0, y)
      setDistance(Math.min(limit, pull.current))
      return true
    },
    end: (cancelled) => {
      const shouldRefresh = !cancelled && pull.current >= limit
      pull.current = 0
      setDistance(0)
      if (shouldRefresh) void refresh()
    },
  })

  return (
    <div className="limo-guidance-stack">
      <div className="limo-guidance-actions">
        <Button
          size="sm"
          variant="secondary"
          loading={state === "pending"}
          disabled={disabled}
          onClick={refresh}
        >
          {refreshLabel === undefined ? t("Refresh") : refreshLabel}
        </Button>
        <div role="status">
          {state === "pending" ? t("Refreshing…") : state === "success" ? t("Refreshed.") : ""}
        </div>
      </div>
      {state === "error" && <Alert tone="danger">{t("Could not refresh. Try again.")}</Alert>}
      <div
        className="limo-pull-region"
        role="region"
        aria-label={label ?? t("Refreshable content")}
        aria-busy={state === "pending"}
        tabIndex={0}
        ref={surface}
      >
        {distance > 0 && (
          <div className="limo-pull-indicator" aria-hidden="true">
            <progress value={distance} max={limit} />
            <span>{distance >= limit ? t("Release to refresh") : t("Pull to refresh")}</span>
          </div>
        )}
        <div className="limo-pull-content" style={{ transform: "translateY(" + distance * 0.55 + "px)" }}>
          {children}
        </div>
      </div>
    </div>
  )
}

export interface SwipeAction {
  id: string
  label: string
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}

export interface SwipeActionsProps {
  label: string
  children: ReactNode
  actions: readonly SwipeAction[]
  actionLabel?: string
  threshold?: number
}

export function SwipeActions({ label, children, actions, actionLabel, threshold = 48 }: SwipeActionsProps) {
  const { t } = useGestureCopy()
  const surface = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const delta = useRef(0)
  const limit = Math.max(24, Number.isFinite(threshold) ? threshold : 48)
  const [panelWidth, setPanelWidth] = useState(0)
  useEffect(() => {
    const element = panel.current
    if (!element) return
    const update = () => setPanelWidth(element.offsetWidth)
    const observer = new ResizeObserver(update)
    observer.observe(element)
    update()
    return () => observer.disconnect()
  }, [])

  useTouchGesture(surface, {
    start: (event) => actions.length > 0 && !hasInteractiveTarget(event),
    move: (x, y, active) => {
      const direction = surface.current && getComputedStyle(surface.current).direction === "rtl" ? -1 : 1
      const distance = -direction * x
      if (!active && (Math.abs(x) <= Math.abs(y) || (open ? distance > 0 : distance < 0))) return false
      const width = panel.current?.offsetWidth || 88
      const position = (open ? width : 0) + distance
      delta.current = distance
      setDrag(Math.min(width, Math.max(position, 0)))
      return true
    },
    end: (cancelled) => {
      if (!cancelled && Math.abs(delta.current) >= limit) setOpen(delta.current > 0)
      delta.current = 0
      setDrag(null)
    },
  })

  return (
    <div
      className="limo-swipe"
      role="group"
      aria-label={label}
      data-open={open || undefined}
      data-dragging={drag !== null || undefined}
      ref={surface}
      style={
        {
          "--limo-swipe-distance": drag === null ? undefined : drag + "px",
          "--limo-swipe-width": panelWidth + "px",
        } as CSSProperties
      }
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return
        event.stopPropagation()
        setOpen(false)
        launcher.current?.focus()
      }}
    >
      <div className="limo-swipe-row">
        <div className="limo-swipe-content">{children}</div>
        {actions.length > 0 && (
          <Button
            ref={launcher}
            variant="ghost"
            size="sm"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
          >
            {actionLabel ?? t("Actions")}
          </Button>
        )}
      </div>
      <div ref={panel} id={panelId} className="limo-swipe-actions" aria-hidden={!open}>
        {actions.map(({ id, label: text, disabled, danger, onSelect }) => (
          <Button
            key={id}
            variant={danger ? "danger" : "secondary"}
            size="sm"
            disabled={disabled || !open}
            onClick={() => {
              setOpen(false)
              launcher.current?.focus()
              onSelect()
            }}
          >
            {text}
          </Button>
        ))}
      </div>
    </div>
  )
}
