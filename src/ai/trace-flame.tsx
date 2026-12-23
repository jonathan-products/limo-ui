"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useMemo, useState, type CSSProperties } from "react"
import { EmptyState } from "../foundations/content.js"

const en = {
  empty: "No trace spans",
  spans: "spans",
  unit: "ms",
  started: "Started at",
  view: "View spans",
  timing: "timing",
  span: "Span",
  startMs: "Start (ms)",
  durationMs: "Duration (ms)",
}
const messages = {
  en,
  "zh-CN": {
    empty: "暂无追踪跨度",
    spans: "跨度",
    unit: "毫秒",
    started: "开始于",
    view: "查看跨度",
    timing: "耗时",
    span: "跨度",
    startMs: "开始（毫秒）",
    durationMs: "时长（毫秒）",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface FlameSpan {
  id: string
  label: string
  start: number
  duration: number
  children?: readonly FlameSpan[]
}
export interface TraceFlameGraphProps {
  label: string
  spans: readonly FlameSpan[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  labels?: {
    empty?: string
    spans?: (label: string) => string
    timing?: (label: string) => string
    /** Selected span's start time, including the ms unit. */
    startedAt?: (start: string) => string
    viewSpans?: string
    span?: string
    /** Table column heading, including the ms unit. */
    start?: string
    /** Table column heading, including the ms unit. */
    duration?: string
  }
}

function layout(spans: readonly FlameSpan[]) {
  const seen = new Set<string>()
  const levels = new Map<number, FlameSpan[]>()
  const stack = spans.map((span) => ({ span, depth: 0 })).reverse()
  let first = Infinity
  let last = 0
  let item = stack.pop()
  while (item) {
    const { span, depth } = item
    const end = span.start + span.duration
    if (!seen.has(span.id) && span.start >= 0 && span.duration >= 0 && Number.isFinite(end)) {
      seen.add(span.id)
      const row = levels.get(depth) ?? []
      row.push(span)
      levels.set(depth, row)
      first = Math.min(first, span.start)
      last = Math.max(last, end)
      for (const child of (span.children ?? []).slice().reverse())
        stack.push({ span: child, depth: depth + 1 })
    }
    item = stack.pop()
  }
  const rows = [...levels.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([depth, spans]) => {
      const lanes: { depth: number; spans: FlameSpan[]; end: number }[] = []
      for (const span of spans.sort((a, b) => a.start - b.start)) {
        const lane = lanes.find((candidate) => candidate.end <= span.start)
        const end = span.start + span.duration
        if (lane) {
          lane.spans.push(span)
          lane.end = end
        } else {
          lanes.push({ depth, spans: [span], end })
        }
      }
      return lanes
    })
  return { rows, first, extent: last - first || 1 }
}

export function TraceFlameGraph({ label, spans, selectedId, onSelect, labels }: TraceFlameGraphProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState<string | null>(null)
  const { rows, first, extent } = useMemo(() => layout(spans), [spans])
  const all = rows.flatMap((row) => row.spans)
  const selected = all.find((span) => span.id === (selectedId === undefined ? local : selectedId))
  if (!rows.length)
    return (
      <AdaptiveHeight>
        <EmptyState title={labels?.empty ?? copy.empty} />
      </AdaptiveHeight>
    )
  const graph = (
    <figure className="limo-flame">
      <figcaption>{label}</figcaption>
      <div className="limo-flame-scroll">
        <ol aria-label={labels?.spans?.(label) ?? label + " " + copy.spans}>
          {rows.map((row, index) => (
            <li key={index} data-tone={row.depth % 3}>
              {row.spans.map((span) => (
                <button
                  key={span.id}
                  type="button"
                  title={span.label + " · " + span.duration + " " + copy.unit}
                  aria-label={`${span.label}${locale === "zh-CN" ? "，" : ", "}${span.duration} ${copy.unit}`}
                  aria-pressed={selected?.id === span.id}
                  style={
                    {
                      "--limo-flame-start": ((span.start - first) / extent) * 100 + "%",
                      "--limo-flame-width": (span.duration / extent) * 100 + "%",
                    } as CSSProperties
                  }
                  onClick={() => {
                    if (selectedId === undefined) setLocal(span.id)
                    onSelect?.(span.id)
                  }}
                >
                  {span.label}
                </button>
              ))}
            </li>
          ))}
        </ol>
      </div>
      {selected && (
        <p role="status">
          {selected.label} · {selected.duration} {copy.unit} ·{" "}
          <span>
            {labels?.startedAt?.(selected.start + " " + copy.unit) ??
              copy.started + " " + selected.start + " " + copy.unit}
          </span>
        </p>
      )}
      <details>
        <summary>{labels?.viewSpans ?? copy.view}</summary>
        <div className="limo-ops-scroll">
          <table
            className="limo-ops-table"
            aria-label={labels?.timing?.(label) ?? label + " " + copy.timing}
          >
            <thead>
              <tr>
                <th scope="col">{labels?.span ?? copy.span}</th>
                <th scope="col">{labels?.start ?? copy.startMs}</th>
                <th scope="col">{labels?.duration ?? copy.durationMs}</th>
              </tr>
            </thead>
            <tbody>
              {all.map((span) => (
                <tr key={span.id}>
                  <th scope="row">{span.label}</th>
                  <td>{span.start}</td>
                  <td>{span.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
  return <AdaptiveHeight>{graph}</AdaptiveHeight>
}
