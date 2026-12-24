"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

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

const en = {
  over: "over budget",
  remaining: "remaining",
  costBreakdown: "Cost breakdown",
  item: "Item",
  cost: "Cost",
  total: "Total",
  rateLimit: "Rate limit reached",
  retryAfter: "Retry after",
  retry: "Retry",
  findMemories: "Find memories",
  remove: "Remove",
  cancel: "Cancel",
  removeDescription: "This entry will be removed from memory.",
  noMemory: "No memories found",
  passed: "passed",
  failed: "failed",
  skipped: "skipped",
  showFailed: "Show failed cases only",
  noCases: "No matching cases",
  contextUsage: "Context usage",
  tokens: "tokens",
  contextBySource: "Context by source",
  source: "Source",
  tokensHeader: "Tokens",
  share: "Budget share",
  noSchedules: "No schedules",
  modelTraffic: "Model traffic",
  model: "Model",
  requests: "Requests",
  errors: "Errors",
}
const messages = {
  en,
  "zh-CN": {
    over: "超出预算",
    remaining: "剩余",
    costBreakdown: "费用明细",
    item: "项目",
    cost: "费用",
    total: "合计",
    rateLimit: "已达到速率限制",
    retryAfter: "重试时间：",
    retry: "重试",
    findMemories: "查找记忆",
    remove: "移除",
    cancel: "取消",
    removeDescription: "此条目将从记忆中移除。",
    noMemory: "未找到记忆",
    passed: "通过",
    failed: "失败",
    skipped: "跳过",
    showFailed: "仅显示失败用例",
    noCases: "没有匹配的用例",
    contextUsage: "上下文使用量",
    tokens: "令牌",
    contextBySource: "按来源查看上下文",
    source: "来源",
    tokensHeader: "令牌",
    share: "预算占比",
    noSchedules: "暂无日程",
    modelTraffic: "模型流量",
    model: "模型",
    requests: "请求数",
    errors: "错误数",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
        {format(Math.abs(remaining))} {remaining < 0 ? copy.over : copy.remaining}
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
export function CostBreakdown({ costs, label, format }: CostBreakdownProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const formatAmount =
    format ??
    (locale === "zh-CN"
      ? new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format
      : dollars.format)
  const rows = costs.filter(({ amount }) => Number.isFinite(amount))
  const table = (
    <div className="limo-ops-scroll">
      <table className="limo-ops-table">
        <caption>{label ?? copy.costBreakdown}</caption>
        <thead>
          <tr>
            <th scope="col">{copy.item}</th>
            <th scope="col">{copy.cost}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, label, amount }) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{formatAmount(amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{copy.total}</th>
            <td>{formatAmount(rows.reduce((sum, { amount }) => sum + amount, 0))}</td>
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
export function RateLimitNotice({ title, resetAt, now, onRetry }: RateLimitNoticeProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
        <strong>{title ?? copy.rateLimit}</strong>
        {future && (
          <p>
            {copy.retryAfter}{" "}
            <time dateTime={resetAt!.toISOString()}>
              {resetAt!.toLocaleTimeString(locale === "zh-CN" ? locale : undefined)}
            </time>
            {locale === "zh-CN" ? "。" : "."}
          </p>
        )}
      </div>
      {onRetry && (
        <Button variant="secondary" disabled={future} onClick={onRetry}>
          {copy.retry}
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
  /** Optional stable search terms (for example, alternate language labels). */
  searchAliases?: readonly string[]
}
export interface MemoryManagerProps {
  memories: readonly MemoryEntry[]
  onRemove?: (id: string) => void
}
export function MemoryManager({ memories, onRemove }: MemoryManagerProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [query, setQuery] = useState("")
  const filter = query.trim().toLocaleLowerCase()
  const visible = memories.filter(({ label, text, searchAliases }) =>
    [label + " " + text, ...(searchAliases ?? [])].some((match) =>
      match.toLocaleLowerCase().includes(filter),
    ),
  )
  const manager = (
    <div className="limo-ops-panel">
      <label>
        {copy.findMemories}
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
                    <Button variant="secondary" size="sm" aria-label={copy.remove + " " + label}>
                      {copy.remove}
                    </Button>
                  }
                  title={locale === "zh-CN" ? `移除「${label}」？` : `Remove ${label}?`}
                  description={copy.removeDescription}
                  confirmLabel={copy.remove}
                  cancelLabel={copy.cancel}
                  onConfirm={() => onRemove(id)}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={copy.noMemory} />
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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [onlyFailures, setOnlyFailures] = useState(false)
  const failures = results.filter(({ status }) => status === "failed")
  const passed = results.filter(({ status }) => status === "passed").length
  const visible = onlyFailures ? failures : results
  const panel = (
    <div className="limo-ops-panel">
      <p role="status">
        {passed} {copy.passed} · {failures.length} {copy.failed} ·{" "}
        {results.length - passed - failures.length} {copy.skipped}
      </p>
      <label>
        <input
          type="checkbox"
          checked={onlyFailures}
          onChange={(event) => setOnlyFailures(event.currentTarget.checked)}
        />{" "}
        {copy.showFailed}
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
                {copy[status]}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={copy.noCases} />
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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const amountLocale = locale === "zh-CN" ? locale : undefined
  const budget = quantity(limit)
  const used = sources.reduce((sum, source) => sum + quantity(source.tokens), 0)
  const percent = (tokens: number) =>
    budget > 0 ? Math.round((quantity(tokens) / budget) * 100) + "%" : "—"
  const breakdown = (
    <div className="limo-ops-panel">
      <Meter label={copy.contextUsage} value={used} max={budget} />
      <span>
        {used.toLocaleString(amountLocale)} / {budget.toLocaleString(amountLocale)} {copy.tokens}
      </span>
      <div className="limo-ops-scroll">
        <table className="limo-ops-table">
          <caption>{copy.contextBySource}</caption>
          <thead>
            <tr>
              <th scope="col">{copy.source}</th>
              <th scope="col">{copy.tokensHeader}</th>
              <th scope="col">{copy.share}</th>
            </tr>
          </thead>
          <tbody>
            {sources.map(({ id, label, tokens }) => (
              <tr key={id}>
                <th scope="row">{label}</th>
                <td>{quantity(tokens).toLocaleString(amountLocale)}</td>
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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  if (!schedules.length)
    return (
      <AdaptiveHeight>
        <EmptyState title={copy.noSchedules} />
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
export function ModelTraffic({ models, label }: { models: readonly ModelTrafficRow[]; label?: string }) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const amountLocale = locale === "zh-CN" ? locale : undefined
  const table = (
    <div className="limo-ops-scroll">
      <table className="limo-ops-table">
        <caption>{label ?? copy.modelTraffic}</caption>
        <thead>
          <tr>
            <th scope="col">{copy.model}</th>
            <th scope="col">{copy.requests}</th>
            <th scope="col">{copy.errors}</th>
          </tr>
        </thead>
        <tbody>
          {models.map(({ id, label, requests, errors }) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{quantity(requests).toLocaleString(amountLocale)}</td>
              <td>{quantity(errors).toLocaleString(amountLocale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{table}</AdaptiveHeight>
}
