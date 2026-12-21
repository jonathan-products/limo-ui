"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useEffect, useState } from "react"
import { Button } from "../controls/actions.js"
import { Switch } from "../controls/choices.js"
import { Badge } from "../controls/status.js"
import { EmptyState, Meter } from "../foundations/content.js"
import { AlertDialog } from "../foundations/disclosure.js"
import { TraceFlameGraph } from "./trace-flame.js"

export { TraceFlameGraph }
export type { FlameSpan, TraceFlameGraphProps } from "./trace-flame.js"

function quantity(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export interface UsageBudgetProps {
  label: string
  used: number
  limit: number
  format?: (value: number) => string
}
export function UsageBudget({ label, used, limit, format = String }: UsageBudgetProps) {
  const count = quantity(used)
  const allowance = quantity(limit)
  const remaining = allowance - count
  return (
    <div className="limo-card limo-ops-panel">
      <Meter label={label} value={count} max={allowance} />
      <strong>
        {format(count)} / {format(allowance)}
      </strong>
      <Badge tone={remaining < 0 ? "danger" : "neutral"}>
        {format(Math.abs(remaining))} {remaining < 0 ? "over budget" : "remaining"}
      </Badge>
    </div>
  )
}

export interface CostItem {
  id: string
  label: string
  amount: number
}
export interface CostBreakdownProps {
  costs: readonly CostItem[]
  label?: string
  format?: (amount: number) => string
}
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
export function CostBreakdown({
  costs,
  label = "Cost breakdown",
  format = (amount) => dollars.format(amount),
}: CostBreakdownProps) {
  const rows = costs.filter(({ amount }) => Number.isFinite(amount))
  const table = (
    <div className="limo-ops-scroll">
      <table className="limo-ops-table">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, label, amount }) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{format(amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{format(rows.reduce((sum, { amount }) => sum + amount, 0))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
  return <AdaptiveHeight>{table}</AdaptiveHeight>
}

export interface RateLimitNoticeProps {
  title?: string
  resetAt?: Date
  now?: number
  onRetry?: () => void
}
export function RateLimitNotice({
  title = "Rate limit reached",
  resetAt,
  now,
  onRetry,
}: RateLimitNoticeProps) {
  const [current, setCurrent] = useState(() => Date.now())
  const time = resetAt?.getTime()
  const future = time != null && Number.isFinite(time) && time > (now ?? current)
  useEffect(() => {
    if (now !== undefined || !future) return
    const remaining = Math.min(2_147_483_647, Math.max(0, time - Date.now()))
    const timer = window.setTimeout(() => setCurrent(Date.now()), remaining)
    return () => window.clearTimeout(timer)
  }, [current, future, now, time])
  const notice = (
    <div className="limo-card limo-ops-panel">
      <div role="status">
        <strong>{title}</strong>
        {future && (
          <p>
            Retry after <time dateTime={resetAt!.toISOString()}>{resetAt!.toLocaleTimeString()}</time>.
          </p>
        )}
      </div>
      {onRetry && (
        <Button variant="secondary" disabled={future} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
  return <AdaptiveHeight>{notice}</AdaptiveHeight>
}

export interface MemoryEntry {
  id: string
  label: string
  text: string
}
export interface MemoryManagerProps {
  memories: readonly MemoryEntry[]
  onRemove?: (id: string) => void
}
export function MemoryManager({ memories, onRemove }: MemoryManagerProps) {
  const [query, setQuery] = useState("")
  const filter = query.trim().toLocaleLowerCase()
  const visible = memories.filter(({ label, text }) =>
    (label + " " + text).toLocaleLowerCase().includes(filter),
  )
  const manager = (
    <div className="limo-ops-panel">
      <label>
        Find memories
        <input
          className="limo-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      {visible.length > 0 ? (
        <ul className="limo-ops-list">
          {visible.map(({ id, label, text }) => (
            <li key={id}>
              <div>
                <strong>{label}</strong>
                <p>{text}</p>
              </div>
              {onRemove && (
                <AlertDialog
                  trigger={
                    <Button variant="secondary" size="sm" aria-label={"Remove " + label}>
                      Remove
                    </Button>
                  }
                  title={`Remove ${label}?`}
                  description="This entry will be removed from memory."
                  confirmLabel="Remove"
                  onConfirm={() => onRemove(id)}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No memories found" />
      )}
    </div>
  )
  return <AdaptiveHeight>{manager}</AdaptiveHeight>
}

export interface EvaluationCase {
  id: string
  label: string
  status: "passed" | "failed" | "skipped"
  detail?: string
}
export function EvaluationResults({ results }: { results: readonly EvaluationCase[] }) {
  const [onlyFailures, setOnlyFailures] = useState(false)
  const failures = results.filter(({ status }) => status === "failed")
  const passed = results.filter(({ status }) => status === "passed").length
  const visible = onlyFailures ? failures : results
  const panel = (
    <div className="limo-ops-panel">
      <p role="status">
        {passed} passed · {failures.length} failed · {results.length - passed - failures.length} skipped
      </p>
      <label>
        <input
          type="checkbox"
          checked={onlyFailures}
          onChange={(event) => setOnlyFailures(event.currentTarget.checked)}
        />{" "}
        Show failed cases only
      </label>
      {visible.length > 0 ? (
        <ul className="limo-ops-list limo-evaluation-results">
          {visible.map(({ id, label, status, detail }) => (
            <li key={id}>
              <div>
                <strong>{label}</strong>
                {detail && <p>{detail}</p>}
              </div>
              <Badge tone={status === "passed" ? "success" : status === "failed" ? "danger" : "neutral"}>
                {status}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No matching cases" />
      )}
    </div>
  )
  return <AdaptiveHeight>{panel}</AdaptiveHeight>
}

export interface ContextSource {
  id: string
  label: string
  tokens: number
}
export function ContextBreakdown({ limit, sources }: { limit: number; sources: readonly ContextSource[] }) {
  const budget = quantity(limit)
  const used = sources.reduce((sum, source) => sum + quantity(source.tokens), 0)
  const percent = (tokens: number) =>
    budget > 0 ? Math.round((quantity(tokens) / budget) * 100) + "%" : "—"
  const breakdown = (
    <div className="limo-ops-panel">
      <Meter label="Context usage" value={used} max={budget} />
      <span>
        {used.toLocaleString()} / {budget.toLocaleString()} tokens
      </span>
      <div className="limo-ops-scroll">
        <table className="limo-ops-table">
          <caption>Context by source</caption>
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">Tokens</th>
              <th scope="col">Budget share</th>
            </tr>
          </thead>
          <tbody>
            {sources.map(({ id, label, tokens }) => (
              <tr key={id}>
                <th scope="row">{label}</th>
                <td>{quantity(tokens).toLocaleString()}</td>
                <td>{percent(tokens)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
  return <AdaptiveHeight>{breakdown}</AdaptiveHeight>
}

export interface AgentSchedule {
  id: string
  label: string
  timing: string
  enabled: boolean
}
export interface AgentSchedulesProps {
  schedules: readonly AgentSchedule[]
  onEnabledChange?: (id: string, enabled: boolean) => void
}
export function AgentSchedules({ schedules, onEnabledChange }: AgentSchedulesProps) {
  if (!schedules.length)
    return (
      <AdaptiveHeight>
        <EmptyState title="No schedules" />
      </AdaptiveHeight>
    )
  const list = (
    <ul className="limo-ops-list">
      {schedules.map(({ id, label, timing, enabled }) => (
        <li key={id}>
          <div>
            <strong>{label}</strong>
            <p>{timing}</p>
          </div>
          <Switch
            aria-label={label}
            checked={enabled}
            disabled={!onEnabledChange}
            onCheckedChange={(value) => onEnabledChange?.(id, value)}
          />
        </li>
      ))}
    </ul>
  )
  return <AdaptiveHeight>{list}</AdaptiveHeight>
}
export interface ModelTrafficRow {
  id: string
  label: string
  requests: number
  errors: number
}
export function ModelTraffic({
  models,
  label = "Model traffic",
}: {
  models: readonly ModelTrafficRow[]
  label?: string
}) {
  const table = (
    <div className="limo-ops-scroll">
      <table className="limo-ops-table">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Requests</th>
            <th scope="col">Errors</th>
          </tr>
        </thead>
        <tbody>
          {models.map(({ id, label, requests, errors }) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{quantity(requests).toLocaleString()}</td>
              <td>{quantity(errors).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{table}</AdaptiveHeight>
}
