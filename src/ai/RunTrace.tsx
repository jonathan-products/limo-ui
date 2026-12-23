"use client"

import { useLimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRowSelection } from "../useRowSelection.js"

import { useCallback, useId, useMemo, useRef, useState } from "react"
import type { CSSProperties, KeyboardEvent, ReactNode } from "react"
import { clsx } from "clsx"
import { Input } from "../controls/fields.js"

export type TraceSpanStatus = "pending" | "running" | "complete" | "error"

export interface TraceSpan {
  id: string
  parentId?: string
  name: string
  /** Search-only aliases, for example localized names and statuses. */
  keywords?: readonly string[]
  /** Milliseconds from the start of the run. */
  startMs: number
  durationMs: number
  status: TraceSpanStatus
  details?: ReactNode
}

export interface RunTraceProps {
  title: ReactNode
  spans: readonly TraceSpan[]
  className?: string
  labels?: {
    /** Both these labels and the default English statuses are searchable. */
    status?: Partial<Record<TraceSpanStatus, string>>
    /** Includes empty traces (total = 0) and filters without matches (visible = 0). */
    count?: (total: number, visible: number) => string
    filter?: string
    filterPlaceholder?: string
    elapsed?: string
    spans?: string
    details?: string
    start?: string
    duration?: string
    parent?: string
    /** Accessible row description. Times include their ms or s unit. */
    timing?: (start: string, duration: string, parent?: string) => string
  }
}
type Labels = RunTraceProps["labels"]

interface SpanRow {
  span: TraceSpan
  depth: number
  parent?: TraceSpan
}

const traceCopyEn = {
  pending: "Pending",
  running: "Running",
  complete: "Complete",
  error: "Error",
  started: "started at ",
  durationPrefix: "duration ",
  child: "child of ",
  details: "Span details",
  start: "Start",
  duration: "Duration",
  parent: "Parent span",
  empty: "No spans recorded",
  noMatch: "No spans match",
  filter: "Filter spans",
  filterPlaceholder: "Filter spans…",
  elapsed: "Elapsed",
  spans: "Spans",
}
const traceCopy = {
  en: traceCopyEn,
  "zh-CN": {
    pending: "待处理",
    running: "运行中",
    complete: "已完成",
    error: "错误",
    started: "开始于 ",
    durationPrefix: "耗时 ",
    child: "父级为 ",
    details: "跨度详情",
    start: "开始",
    duration: "耗时",
    parent: "父级跨度",
    empty: "暂无跨度记录",
    noMatch: "未找到匹配跨度",
    filter: "筛选跨度",
    filterPlaceholder: "筛选跨度…",
    elapsed: "已用时间",
    spans: "跨度",
  },
} satisfies Record<"en" | "zh-CN", Record<keyof typeof traceCopyEn, string>>

const clocks = {
  en: new Intl.NumberFormat("en", { maximumFractionDigits: 2 }),
  "zh-CN": new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }),
}
function timeLabel(ms: number, locale: keyof typeof traceCopy) {
  const clock = clocks[locale]
  return ms >= 1000
    ? clock.format(ms / 1000) + (locale === "en" ? " s" : " 秒")
    : clock.format(ms) + (locale === "en" ? " ms" : " 毫秒")
}
function elapsed(ms: number) {
  return Number.isFinite(ms) ? Math.min(Math.max(0, ms), Number.MAX_SAFE_INTEGER) : 0
}

function orderSpans(spans: readonly TraceSpan[]) {
  const byId = new Map<string, TraceSpan>()
  for (const span of spans) {
    if (byId.has(span.id)) continue
    byId.set(span.id, {
      ...span,
      startMs: elapsed(span.startMs),
      durationMs: elapsed(span.durationMs),
    })
  }

  const sorted = [...byId.values()].sort((a, b) => a.startMs - b.startMs)
  const children = new Map<string, TraceSpan[]>()
  const roots: TraceSpan[] = []
  for (const span of sorted) {
    const parent = span.parentId === undefined ? undefined : byId.get(span.parentId)
    if (!parent || parent === span) {
      roots.push(span)
      continue
    }
    const siblings = children.get(parent.id) ?? []
    siblings.push(span)
    children.set(parent.id, siblings)
  }

  const rows: SpanRow[] = []
  const seen = new Set<string>()
  // Include a root for any cycle that the main traversal could not reach.
  for (const root of [...roots, ...sorted]) {
    const stack: SpanRow[] = [{ span: root, depth: 0 }]
    while (stack.length) {
      const row = stack.pop()!
      if (seen.has(row.span.id)) continue
      seen.add(row.span.id)
      rows.push(row)
      const branch = children.get(row.span.id) ?? []
      for (let i = branch.length - 1; i >= 0; i -= 1) {
        stack.push({ span: branch[i], parent: row.span, depth: row.depth + 1 })
      }
    }
  }
  return rows
}

function filterSpans(rows: readonly SpanRow[], query: string, statuses: NonNullable<Labels>["status"]) {
  const term = query.toLowerCase().trim()
  if (!term) return rows

  const visible = new Set<string>()
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const { span, parent } = rows[i]
    const translated = statuses?.[span.status]
    if (
      visible.has(span.id) ||
      (span.name + " " + traceCopy.en[span.status]).toLowerCase().includes(term) ||
      (span.name + " " + traceCopy["zh-CN"][span.status]).toLowerCase().includes(term) ||
      (translated && (span.name + " " + translated).toLowerCase().includes(term)) ||
      span.keywords?.some((keyword) => keyword.toLowerCase().includes(term))
    ) {
      visible.add(span.id)
      if (parent) visible.add(parent.id)
    }
  }
  return rows.filter(({ span }) => visible.has(span.id))
}

function navigateSpans(event: KeyboardEvent<HTMLButtonElement>, index: number, count: number) {
  const destinations: Record<string, number> = {
    ArrowDown: Math.min(count - 1, index + 1),
    ArrowUp: Math.max(0, index - 1),
    Home: 0,
    End: count - 1,
  }
  const target = destinations[event.key]
  if (typeof target !== "number") return
  event.preventDefault()
  event.currentTarget.closest("ol")?.querySelectorAll("button")[target]?.focus()
}

function Status({ status, labels }: { status: TraceSpanStatus; labels: Labels }) {
  const { locale } = useLimoLocale()
  return (
    <span className="limo-trace-status" data-status={status}>
      <span aria-hidden />
      {labels?.status?.[status] ?? traceCopy[locale][status]}
    </span>
  )
}

interface SpanButtonProps {
  labels: Labels
  row: SpanRow
  range: number
  selected: boolean
  inspectId: string
  onSelect: (id: string) => void
  onNavigate: (event: KeyboardEvent<HTMLButtonElement>) => void
  onFocusedRemoval: (button: HTMLButtonElement) => void
}

function SpanButton({
  row,
  labels,
  range,
  selected,
  inspectId,
  onSelect,
  onNavigate,
  onFocusedRemoval,
}: SpanButtonProps) {
  const id = useId()
  const button = useRef<HTMLButtonElement | null>(null)
  const setButton = useCallback(
    (node: HTMLButtonElement | null) => {
      const previous = button.current
      if (!node && previous && previous.ownerDocument.activeElement === previous) {
        onFocusedRemoval(previous)
      }
      button.current = node
    },
    [onFocusedRemoval],
  )
  const { locale } = useLimoLocale()
  const copy = traceCopy[locale]
  const { span, depth, parent } = row
  const scale = range || 1
  const barStyle = {
    "--limo-trace-start": (span.startMs / scale) * 100 + "%",
    "--limo-trace-width": (span.durationMs / scale) * 100 + "%",
  } as CSSProperties
  const start = timeLabel(span.startMs, locale)
  const duration = timeLabel(span.durationMs, locale)
  const summary =
    labels?.timing?.(start, duration, parent?.name) ??
    [
      copy.started + start,
      copy.durationPrefix + duration,
      ...(parent ? [copy.child + parent.name] : []),
    ].join(locale === "en" ? ", " : "，")

  return (
    <button
      ref={setButton}
      type="button"
      className="limo-trace-row"
      aria-describedby={id + "-timing"}
      aria-controls={inspectId}
      aria-pressed={selected}
      onFocus={() => onSelect(span.id)}
      onClick={() => onSelect(span.id)}
      onKeyDown={onNavigate}
    >
      <span
        className="limo-trace-label"
        style={{ "--limo-trace-depth": Math.min(depth, 4) } as CSSProperties}
      >
        <span>{span.name}</span> <Status status={span.status} labels={labels} />
      </span>
      <span className="limo-trace-lane" aria-hidden>
        <span
          className="limo-trace-bar"
          data-status={span.status}
          data-instant={span.durationMs === 0 ? "" : undefined}
          style={barStyle}
        />
      </span>
      <span hidden id={id + "-timing"}>
        {summary}
      </span>
    </button>
  )
}

function SpanDetails({ id, row: { span, parent }, labels }: { id: string; row: SpanRow; labels: Labels }) {
  const { locale } = useLimoLocale()
  const copy = traceCopy[locale]
  return (
    <section id={id} aria-label={labels?.details ?? copy.details} className="limo-trace-details">
      <strong>{span.name}</strong>
      <Status status={span.status} labels={labels} />
      <dl>
        <div>
          <dt>{labels?.start ?? copy.start}</dt>
          <dd>{timeLabel(span.startMs, locale)}</dd>
        </div>
        <div>
          <dt>{labels?.duration ?? copy.duration}</dt>
          <dd>{timeLabel(span.durationMs, locale)}</dd>
        </div>
        {parent && (
          <div>
            <dt>{labels?.parent ?? copy.parent}</dt>
            <dd>{parent.name}</dd>
          </div>
        )}
      </dl>
      {span.details && <div>{span.details}</div>}
    </section>
  )
}

function spanCount(total: number, visible: number, locale: keyof typeof traceCopy) {
  const copy = traceCopy[locale]
  if (!total) return copy.empty
  if (!visible) return copy.noMatch
  if (locale === "zh-CN") return total === visible ? total + " 个跨度" : visible + " / " + total + " 个跨度"
  if (total !== visible) return visible + " of " + total + " spans"
  return total === 1 ? "1 span" : total + " spans"
}

export function RunTrace({ title, spans, className, labels }: RunTraceProps) {
  const { locale } = useLimoLocale()
  const copy = traceCopy[locale]
  const id = useId()
  const inspectId = id + "-details"
  const heading = useRef<HTMLElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string>()
  const restoreFocus = useCallback((removed: HTMLButtonElement) => {
    // The commit has finished updating the list and the selected row when this runs.
    queueMicrotask(() => {
      const { ownerDocument } = removed
      if (removed.isConnected || ownerDocument.activeElement !== ownerDocument.body) return
      const selectedButton = list.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      const target = selectedButton ?? heading.current
      target?.focus()
    })
  }, [])
  const rows = useMemo(() => orderSpans(spans), [spans])
  const filtered = useMemo(() => filterSpans(rows, query, labels?.status), [rows, query, labels?.status])
  const selected = filtered.find(({ span }) => span.id === selectedId) ?? filtered[0]
  useRowSelection(list, '.limo-trace-row[aria-pressed="true"]', selected?.span.id, filtered)
  const duration = rows.reduce((max, { span }) => Math.max(max, span.startMs + span.durationMs), 0)

  return (
    <section aria-labelledby={id} className={clsx("limo-trace", className)}>
      <div className="limo-trace-header">
        <strong ref={heading} id={id} tabIndex={-1}>
          {title}
        </strong>
        <span role="status">
          {labels?.count?.(rows.length, filtered.length) ?? spanCount(rows.length, filtered.length, locale)}
        </span>
      </div>
      <AdaptiveHeight contentClassName="limo-trace-content">
        {rows.length > 0 && (
          <Input
            type="search"
            aria-label={labels?.filter ?? copy.filter}
            placeholder={
              labels?.filterPlaceholder ??
              (labels?.filter !== undefined ? labels.filter + "…" : copy.filterPlaceholder)
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        {selected && (
          <div className="limo-trace-body">
            <div>
              <div className="limo-trace-axis" aria-hidden>
                <span>{labels?.elapsed ?? copy.elapsed}</span>
                <span className="limo-trace-ticks">
                  <span>{timeLabel(0, locale)}</span>
                  {duration > 0 && <span>{timeLabel(duration, locale)}</span>}
                </span>
              </div>
              <ol
                ref={list}
                className="limo-trace-list"
                role="list"
                aria-label={labels?.spans ?? copy.spans}
              >
                {filtered.map((row, index) => (
                  <li key={row.span.id}>
                    <SpanButton
                      labels={labels}
                      row={row}
                      range={duration}
                      selected={row === selected}
                      inspectId={inspectId}
                      onSelect={setSelectedId}
                      onNavigate={(event) => navigateSpans(event, index, filtered.length)}
                      onFocusedRemoval={restoreFocus}
                    />
                  </li>
                ))}
              </ol>
            </div>
            <AdaptiveHeight>
              <SpanDetails key={selected.span.id} id={inspectId} row={selected} labels={labels} />
            </AdaptiveHeight>
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
