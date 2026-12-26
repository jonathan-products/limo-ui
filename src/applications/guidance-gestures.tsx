"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Button } from "../controls/actions.js"
import { useTouchGesture } from "../motion/useTouchGesture.js"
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
  const content = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLProgressElement>(null)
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

  const cancel = useTouchGesture(surface, {
    start: (event) =>
      !disabled && !lock.current && (surface.current?.scrollTop ?? 0) <= 0 && !hasInteractiveTarget(event),
    move: (x, y, active) => {
      if (disabled || lock.current || (!active && (y <= 0 || y <= Math.abs(x)))) return false
      const region = surface.current
      if (!region || !content.current || !progress.current) return false
      const distance = Math.max(0, Math.min(y, limit))
      pull.current = distance
      region.toggleAttribute("data-pulling", distance > 0)
      region.toggleAttribute("data-ready", distance >= limit)
      progress.current.value = distance
      content.current.style.transform = "translateY(" + distance * 0.55 + "px)"
      return true
    },
    end: (cancelled) => {
      const shouldRefresh = !cancelled && pull.current >= limit
      pull.current = 0
      surface.current?.removeAttribute("data-pulling")
      surface.current?.removeAttribute("data-ready")
      content.current?.style.removeProperty("transform")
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
          onClick={() => {
            cancel()
            void refresh()
          }}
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
        onKeyDown={(event) => {
          if (event.key === "Escape" && pull.current) {
            event.stopPropagation()
            cancel()
          }
        }}
      >
        <div className="limo-pull-indicator" aria-hidden="true">
          <progress ref={progress} max={limit} />
          <span>{t("Pull to refresh")}</span>
          <span>{t("Release to refresh")}</span>
        </div>
        <div className="limo-pull-content" ref={content}>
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
  const row = useRef<HTMLDivElement>(null)
  const drag = useRef<{ start: number; width: number; sign: number; delta: number } | null>(null)
  const limit = Math.max(24, Number.isFinite(threshold) ? threshold : 48)
  const [panelWidth, setPanelWidth] = useState(0)
  useEffect(() => {
    const element = panel.current
    if (!element) return
    const update = () => setPanelWidth(element.offsetWidth)
    update()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const cancel = useTouchGesture(surface, {
    start: (event) => actions.length > 0 && !hasInteractiveTarget(event),
    move: (x, y, active) => {
      if (!surface.current || !row.current || !panel.current || !actions.length) return false
      if (!active) {
        if (Math.abs(x) <= Math.abs(y)) return false
        // Read the visible position only when taking over a settling row.
        const style = getComputedStyle(row.current)
        const sign = style.direction === "rtl" ? 1 : -1
        if (open ? x * sign > 0 : x * sign < 0) return false
        const width = panel.current.offsetWidth
        const start = Number.parseFloat(style.marginInlineEnd) || 0
        drag.current = { start, width, sign, delta: 0 }
        surface.current.setAttribute("data-dragging", "")
      }
      const frame = drag.current
      if (!frame) return false
      const delta = frame.sign * x
      drag.current = { ...frame, delta }
      const distance = Math.min(frame.width, Math.max(frame.start + delta, 0))
      row.current.style.marginInlineEnd = distance + "px"
      return true
    },
    end: (cancelled) => {
      const delta = drag.current?.delta ?? 0
      if (!cancelled && Math.abs(delta) >= limit) {
        const commands = panel.current
        if (delta < 0 && commands?.contains(commands.ownerDocument.activeElement)) {
          launcher.current?.focus({ preventScroll: true })
        }
        setOpen(delta > 0)
      }
      drag.current = null
      surface.current?.removeAttribute("data-dragging")
      row.current?.style.removeProperty("margin-inline-end")
    },
  })

  useEffect(() => {
    if (!actions.length) {
      cancel()
      setOpen(false)
    }
  }, [actions.length, cancel])

  return (
    <div
      className="limo-swipe"
      role="group"
      aria-label={label}
      data-open={open || undefined}
      ref={surface}
      style={{ "--limo-swipe-width": panelWidth + "px" } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || (!open && !drag.current)) return
        event.stopPropagation()
        cancel()
        setOpen(false)
        launcher.current?.focus()
      }}
    >
      <div className="limo-swipe-row" ref={row}>
        <div className="limo-swipe-content">{children}</div>
        {actions.length > 0 && (
          <Button
            ref={launcher}
            variant="ghost"
            size="sm"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              cancel()
              setOpen(!open)
            }}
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
              cancel()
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
