import { useRef, useState } from "react"
import { AdaptiveHeight, Button, CostBreakdown, ModelTraffic, SearchField } from "@limo-ui/react"
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Minus,
  RotateCw,
  SlidersHorizontal,
  X,
} from "lucide-react"
import type { Locale } from "../../i18n"
import { model, models, money, ordered, sum, type Attempt, type RecordItem } from "./engine"
import { activityCopy } from "./activityCopy"
import "./activity.css"

type ActivityProps = {
  locale: Locale
  records: RecordItem[]
  selected: number
  select: (id: number) => void
  restore: (item: RecordItem) => void
  retry: (item: RecordItem) => void
  busy: boolean
  limit: number
}
type Selection = { locale: Locale; item: RecordItem }
const filters = ["all", "success", "fallback", "failed", "blocked", "stopped"] as const
type Filter = (typeof filters)[number]
function requestId(item: RecordItem) {
  return "#" + String(item.id).padStart(3, "0")
}
function isFallback(item: RecordItem) {
  return item.status === "success" && item.attempts.length > 1
}
function isError(a: Attempt) {
  return a.outcome === "rate" || a.outcome === "outage"
}
function matches(item: RecordItem, filter: Filter, query: string) {
  if (filter === "fallback" ? !isFallback(item) : filter !== "all" && item.status !== filter) return false
  const term = query.trim().toLowerCase()
  if (!term || requestId(item).includes(term) || ("#" + item.id).includes(term)) return true
  const keywords = item.attempts.flatMap(({ id, outcome }) => [
    model(id).name,
    model(id).provider,
    outcome === "rate" ? "429" : outcome === "outage" ? "503" : "",
  ])
  return keywords.some((s) => s.toLowerCase().includes(term))
}

export function Decision({ locale, item }: Selection) {
  const t = activityCopy[locale]
  if (!item.attempts.length)
    return <p className="br-attempt-none">{item.status === "stopped" ? t.interrupted : t.unassigned}</p>
  return (
    <ol className="br-attempt" aria-label={t.decisions}>
      {item.attempts.map((a) => {
        const served = a.outcome === "ok"
        const Icon = served ? Check : isError(a) ? X : Minus
        return (
          <li key={a.id} data-result={served ? "ok" : isError(a) ? "error" : "skipped"}>
            <span className="br-attempt-icon">
              <Icon size={13} aria-hidden="true" strokeWidth={2.6} />
            </span>
            <div className="br-attempt-model">
              <strong>{model(a.id).name}</strong>
              <span>{t[a.outcome === "budget" ? "remaining" : a.outcome]}</span>
            </div>
            <div className="br-attempt-cost">
              <span>{money(served ? item.paid : a.estimate)}</span>
              <span>
                {served ? t.billed : t.estimate}
                {a.elapsed > 0 && " · " + a.elapsed + " ms"}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function Totals({ locale, records }: Pick<ActivityProps, "locale" | "records">) {
  const t = activityCopy[locale]
  const attempts = records.flatMap((r) => r.attempts)
  const traffic = models
    .map(({ id, name }) => {
      const called = attempts.filter((a) => a.id === id && (a.outcome === "ok" || isError(a)))
      return { id, label: name, requests: called.length, errors: called.filter(isError).length }
    })
    .filter((m) => m.requests > 0)
  const costs = traffic
    .map(({ id, label }) => ({
      id,
      label,
      amount: sum(records.filter((r) => r.attempts.some((a) => a.id === id && a.outcome === "ok"))),
    }))
    .filter((m) => m.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  if (!traffic.length) return <p className="br-log-note">{t.noAttempts}</p>
  return (
    <div className="br-log-tables">
      <ModelTraffic models={traffic} label={t.traffic} />
      {costs.length ? (
        <CostBreakdown costs={costs} format={money} label={t.costs} />
      ) : (
        <p className="br-log-note">{t.noCost}</p>
      )}
    </div>
  )
}

function Status({ locale, item }: Selection) {
  const t = activityCopy[locale]
  return (
    <span className="br-log-status" data-status={item.status}>
      {t[isFallback(item) ? "fallback" : item.status]}
    </span>
  )
}

function Snapshot({ item, locale }: Selection) {
  const { config } = item
  const t = activityCopy[locale]
  return (
    <dl className="br-log-snapshot">
      <div>
        <dt>{t.tokens}</dt>
        <dd>
          {config.input.toLocaleString(locale)} / {config.output.toLocaleString(locale)}
        </dd>
      </div>
      <div>
        <dt>{t.budget}</dt>
        <dd>
          {money(item.spentBefore)} / {money(config.limit)}
        </dd>
      </div>
      <div>
        <dt>{t.sort}</dt>
        <dd>
          {t[config.sort]} · {config.fallback ? t.fallbackOn : t.fallbackOff}
        </dd>
      </div>
      <div>
        <dt>{t.required}</dt>
        <dd>{config.required.map((key) => t[key]).join(" · ") || t.any}</dd>
      </div>
      <div>
        <dt>{t.simulation}</dt>
        <dd>{config.fault === "none" ? t.normal : config.fault === "rate" ? t.limited : t.offline}</dd>
      </div>
      <div>
        <dt>{t.queue}</dt>
        <dd>
          {ordered(config)
            .map((id) => model(id).name)
            .join(" → ") || t.unassigned}
        </dd>
      </div>
    </dl>
  )
}

function Details({
  item,
  locale,
  busy,
  restore,
  retry,
  limit,
}: Selection & Pick<ActivityProps, "busy" | "restore" | "retry" | "limit">) {
  const t = activityCopy[locale]
  return (
    <section className="br-log-panel" aria-label={t.details}>
      <div className="br-log-top">
        <h3>
          {t.details} <span>{requestId(item)}</span>
        </h3>
        <Status locale={locale} item={item} />
      </div>
      <div className="br-log-actions">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => restore(item)}>
          <SlidersHorizontal size={14} aria-hidden="true" />
          {t.edit}
        </Button>
        <Button size="sm" disabled={busy} onClick={() => retry(item)}>
          <RotateCw size={14} aria-hidden="true" />
          {t.retry}
        </Button>
      </div>
      <p className="br-log-hint">
        {t.help} <b>{money(limit)}</b>
      </p>
      <AdaptiveHeight>
        <div className="br-log-top">
          <h4>{t.decisions}</h4>
          <span>
            {item.elapsed} ms · {money(item.paid)}
          </span>
        </div>
        <Decision locale={locale} item={item} />
        <Snapshot item={item} locale={locale} />
      </AdaptiveHeight>
    </section>
  )
}

function Row({ locale, item, chosen, open }: Selection & { chosen: boolean; open: () => void }) {
  const t = activityCopy[locale]
  const target = item.attempts.at(-1)
  return (
    <button type="button" className="br-log-row" aria-pressed={chosen} onClick={open}>
      <span className="br-log-id">{requestId(item)}</span>
      <span className="br-log-model">{target ? model(target.id).name : t.unassigned}</span>
      <Status item={item} locale={locale} />
      <span className="br-log-time">{item.elapsed} ms</span>
      <span className="br-log-price">{money(item.paid)}</span>
      <ChevronRight size={14} aria-hidden="true" />
    </button>
  )
}

export function useActivityFilters() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  function reveal(item: RecordItem) {
    if (!matches(item, filter, "")) setFilter("all")
    if (!matches(item, "all", query)) setQuery("")
  }
  return { query, setQuery, filter, setFilter, reveal }
}

export function Activity({
  locale,
  records,
  selected,
  select,
  controls,
  ...actions
}: ActivityProps & { controls: ReturnType<typeof useActivityFilters> }) {
  const t = activityCopy[locale]
  const { query, setQuery, filter, setFilter } = controls
  const detail = useRef<HTMLDivElement>(null)
  const rows = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const visible = records.filter((item) => matches(item, filter, query)).reverse()
  const item = visible.find((r) => r.id === selected) ?? visible[0]
  const success = visible.filter((r) => r.status === "success").length
  function clear() {
    setQuery("")
    setFilter("all")
    field.current?.focus()
  }
  function open(id: number) {
    select(id)
    const target = detail.current
    if (target && target.getBoundingClientRect().top > (rows.current?.getBoundingClientRect().top ?? 0)) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: "start" })
    }
  }
  return (
    <div className="br-log">
      <div className="br-log-header">
        <h3>{t.history}</h3>
        <dl aria-live="polite">
          <div>
            <dt>{t.count}</dt>
            <dd>{visible.length}</dd>
          </div>
          <div>
            <dt>{t.rateLabel}</dt>
            <dd>{visible.length ? Math.round((success / visible.length) * 100) + "%" : "—"}</dd>
          </div>
          <div>
            <dt>{t.billed}</dt>
            <dd>{money(sum(visible))}</dd>
          </div>
        </dl>
      </div>
      {records.length === 0 ? (
        <p className="br-log-empty">{t.noRecords}</p>
      ) : (
        <>
          <div className="br-log-ledger">
            <div className="br-log-controls">
              <SearchField
                aria-label={t.search}
                placeholder={t.placeholder}
                clearLabel={t.clearQuery}
                value={query}
                onValueChange={setQuery}
                ref={field}
              />
              <div className="br-log-filter">
                <select
                  aria-label={t.filter}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as Filter)}
                >
                  {filters.map((key) => (
                    <option key={key} value={key}>
                      {t[key]}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </div>
            </div>
            <div ref={rows} className="br-log-rows" role="group" aria-label={t.history}>
              {visible.map((row) => (
                <Row
                  key={row.id}
                  item={row}
                  locale={locale}
                  chosen={item.id === row.id}
                  open={() => open(row.id)}
                />
              ))}
              {!item && (
                <div className="br-log-empty">
                  <span role="status">{t.empty}</span>
                  <Button size="sm" variant="secondary" onClick={clear}>
                    {t.reset}
                  </Button>
                </div>
              )}
            </div>
          </div>
          {item && (
            <>
              <div className="br-log-detail" ref={detail} tabIndex={-1}>
                <Button
                  className="br-log-back"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    rows.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
                  }
                >
                  <ArrowUp size={14} aria-hidden="true" />
                  {t.back}
                </Button>
                <Details locale={locale} item={item} {...actions} />
              </div>
              <div className="br-log-summary">
                <Totals locale={locale} records={visible} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
