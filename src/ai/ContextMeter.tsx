"use client"

import { clsx } from "clsx"
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"

export interface ContextMeterProps {
  max: number
  segments: readonly { label: string; value: number; color?: string }[]
  label?: string
  className?: string
}

const colors = ["var(--limo-accent)", "var(--limo-success)", "var(--limo-warning)", "var(--limo-muted)"]
const positive = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumSignificantDigits: 4 })
const exact = new Intl.NumberFormat("en", { maximumSignificantDigits: 21 })
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 })

function meterParts(segments: ContextMeterProps["segments"], max: number) {
  const limit = positive(max) || 1
  const parts = segments.map(({ label, value, color }, index) => ({
    index,
    key: index + ":" + label,
    label,
    value: positive(value),
    color: color ?? colors[index % colors.length],
  }))
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const remaining = {
    index: parts.length,
    key: "remaining",
    label: "Remaining",
    value: limit - total,
    color: "var(--limo-subtle)",
  }
  const bars = [...parts, remaining].filter((part) => part.value > 0)
  return { limit, total, parts, bars }
}

type Inspection = { hover?: string; focus?: string; pinned?: string }

type Parts = ReturnType<typeof meterParts>["parts"]

function useInspection(bars: Parts) {
  const root = useRef<HTMLDivElement>(null)
  const [state, set] = useState<Inspection>({})
  const current = state.hover ?? state.focus ?? state.pinned
  const active = bars.find(({ key }) => key === current)
  // Drop stale previews when the host removes a segment or fills the remaining capacity.
  if (current && !active) set({})
  useEffect(() => {
    const panel = root.current
    if (!panel || !current) return
    const owner = panel.ownerDocument
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (event.composedPath().includes(panel)) event.stopPropagation()
      set({})
    }
    const outside = (event: globalThis.PointerEvent) => {
      if (!event.composedPath().includes(panel)) set({})
    }
    owner.addEventListener("keydown", dismiss, true)
    owner.addEventListener("pointerdown", outside)
    return () => {
      owner.removeEventListener("keydown", dismiss, true)
      owner.removeEventListener("pointerdown", outside)
    }
  }, [current])
  function preview(key: string) {
    return {
      "data-active": key === current ? "" : undefined,
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType !== "touch") set((prior) => ({ ...prior, hover: key }))
      },
      onPointerLeave: () => set((prior) => ({ ...prior, hover: undefined })),
    }
  }
  function inspect(key: string) {
    return {
      ...preview(key),
      "data-muted": current && current !== key ? "" : undefined,
      "aria-pressed": state.pinned === key,
      onFocus: () => set({ focus: key }),
      onBlur: () => set(({ hover }) => ({ hover })),
      onClick: () => set((prior) => (prior.pinned === key ? {} : { pinned: key })),
    }
  }
  return { root, active, preview, inspect }
}

function Capacity({
  id,
  label,
  total,
  limit,
  active,
}: {
  id: string
  label: string
  total: number
  limit: number
  active?: { label: string; value: number }
}) {
  return (
    <div className="limo-capacity">
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(total, limit)}
        aria-valuetext={total + " of " + limit}
      >
        {compact.format(total)} <small>of {compact.format(limit)}</small>
      </div>
      {active && (
        <div
          id={id}
          role="tooltip"
          aria-label={"Share of " + exact.format(limit)}
          className="limo-meter-detail"
        >
          <span>{active.label}</span>
          <strong>{exact.format(active.value)}</strong>
          <small>{percent.format(active.value / limit)}</small>
        </div>
      )}
    </div>
  )
}

function Legend({
  parts,
  id,
  preview,
}: {
  parts: Parts
  id: string
  preview: ReturnType<typeof useInspection>["preview"]
}) {
  if (!parts.length) return null
  return (
    <div className="limo-key">
      {parts.map(({ key, label, value, color, index }) => {
        const content = (
          <>
            <i style={{ backgroundColor: color }} />
            <span>{label}</span> <span className="limo-key-number">{compact.format(value)}</span>
          </>
        )
        return !value ? (
          <span key={key}>{content}</span>
        ) : (
          <label key={key} htmlFor={id + "-" + index} {...preview(key)}>
            {content}
          </label>
        )
      })}
    </div>
  )
}

export function ContextMeter({ max, segments, label = "Context", className }: ContextMeterProps) {
  const id = useId()
  const { limit, total, parts, bars } = meterParts(segments, max)
  const { root, active, preview, inspect } = useInspection(bars)
  const range = Math.max(limit, total)
  return (
    <div ref={root} className={clsx("limo-context", className)}>
      <AdaptiveHeight>
        <strong>{label}</strong>
        <Capacity id={id} label={label} total={total} limit={limit} active={active} />
        <div className="limo-meter" style={{ "--limo-segments": bars.length } as CSSProperties}>
          {bars.map(({ key, label, value, color, index }) => (
            <button
              key={key}
              id={id + "-" + index}
              type="button"
              aria-label={label + ", " + exact.format(value) + ", " + percent.format(value / limit)}
              aria-describedby={active?.key === key ? id : undefined}
              style={{ flex: value / range }}
              {...inspect(key)}
            >
              <span aria-hidden="true" style={{ backgroundColor: color }} />
            </button>
          ))}
        </div>
        <Legend parts={parts} id={id} preview={preview} />
      </AdaptiveHeight>
    </div>
  )
}
