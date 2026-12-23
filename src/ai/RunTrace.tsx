"use client"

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

const statusLabels: Record<TraceSpanStatus, string> = {
  pending: "Pending",
  running: "Running",
  complete: "Complete",
  error: "Error",
}

const clock = new Intl.NumberFormat("en", { maximumFractionDigits: 2 })

function timeLabel(ms: number) {
  return ms >= 1000 ? clock.format(ms / 1000) + " s" : clock.format(ms) + " ms"
}

function elapsed(ms: number) {
  return Number.isFinite(ms) ? Math.min(Math.max(0, ms), Number.MAX_SAFE_INTEGER) : 0
}

function orderSpans(spans: readonly TraceSpan[]) {
  const byId = new Map<string, TraceSpan>()
  for (const span of spans) {
    if (byId.has(span.id)) continue
    byId.set(span.id, { ...span, startMs: elapsed(span.startMs), durationMs: elapsed(span.durationMs) })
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
      (span.name + " " + statusLabels[span.status]).toLowerCase().includes(term) ||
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
  return (
    <span className="limo-trace-status" data-status={status}>
      <span aria-hidden />
      {labels?.status?.[status] ?? statusLabels[status]}
    </span>
  )
}

interface SpanButtonProps {
  row: SpanRow
  labels: Labels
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
  const { span, depth, parent } = row
  const scale = range || 1
  const barStyle = {
    "--limo-trace-start": (span.startMs / scale) * 100 + "%",
    "--limo-trace-width": (span.durationMs / scale) * 100 + "%",
  } as CSSProperties
  const start = timeLabel(span.startMs)
  const duration = timeLabel(span.durationMs)
  const summary =
    labels?.timing?.(start, duration, parent?.name) ??
    ["started at " + start, "duration " + duration, ...(parent ? ["child of " + parent.name] : [])].join(
      ", ",
    )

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
  return (
    <section id={id} aria-label={labels?.details ?? "Span details"} className="limo-trace-details">
      <strong>{span.name}</strong>
      <Status status={span.status} labels={labels} />
      <dl>
        <div>
          <dt>{labels?.start ?? "Start"}</dt>
          <dd>{timeLabel(span.startMs)}</dd>
        </div>
        <div>
          <dt>{labels?.duration ?? "Duration"}</dt>
          <dd>{timeLabel(span.durationMs)}</dd>
        </div>
        {parent && (
          <div>
            <dt>{labels?.parent ?? "Parent span"}</dt>
            <dd>{parent.name}</dd>
          </div>
        )}
      </dl>
      {span.details && <div>{span.details}</div>}
    </section>
  )
}

function spanCount(total: number, visible: number) {
  if (!total) return "No spans recorded"
  if (!visible) return "No spans match"
  if (total !== visible) return visible + " of " + total + " spans"
  return total === 1 ? "1 span" : total + " spans"
}

export function RunTrace({ title, spans, className, labels }: RunTraceProps) {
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
        <span role="status">{(labels?.count ?? spanCount)(rows.length, filtered.length)}</span>
      </div>
      <AdaptiveHeight contentClassName="limo-trace-content">
        {rows.length > 0 && (
          <Input
            type="search"
            aria-label={labels?.filter ?? "Filter spans"}
            placeholder={labels?.filterPlaceholder ?? (labels?.filter ?? "Filter spans") + "…"}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        {selected && (
          <div className="limo-trace-body">
            <div>
              <div className="limo-trace-axis" aria-hidden>
                <span>{labels?.elapsed ?? "Elapsed"}</span>
                <span className="limo-trace-ticks">
                  <span>0 ms</span>
                  {duration > 0 && <span>{timeLabel(duration)}</span>}
                </span>
              </div>
              <ol ref={list} className="limo-trace-list" role="list" aria-label={labels?.spans ?? "Spans"}>
                {filtered.map((row, index) => (
                  <li key={row.span.id}>
                    <SpanButton
                      row={row}
                      labels={labels}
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
