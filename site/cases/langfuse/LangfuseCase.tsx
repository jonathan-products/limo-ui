import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import {
  Button,
  DataGrid,
  Drawer,
  FilterBuilder,
  MetricCard,
  SearchField,
  type DataSort,
  type FilterRule,
  type TableColumn,
} from "@limo-ui/react"
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Filter,
  SearchX,
  Layers3,
  SlidersHorizontal,
} from "lucide-react"
import { filterTraces, summary, type Rating, type Trace } from "./model"
import { Compare, Evaluation, Trends, money, seconds, number, type Scores } from "./Compare"
import { Inspector } from "./Inspector"
import { copy, type Copy, type Locale } from "./copy"
import { localizedTraces } from "./scenarios"
import "./langfuse.css"
import "./inspector.css"

const fields = (t: Copy) => [
  { id: "name", label: t.name },
  { id: "status", label: t.status },
  { id: "model", label: t.Model },
  { id: "tool", label: t.Tool },
  { id: "rating", label: t.rating },
]
const emptyRule: FilterRule = { field: "model", operator: "contains", value: "" }
function Filters({
  t,
  rules,
  apply,
}: {
  t: Copy
  rules: FilterRule[]
  apply: (rules: FilterRule[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<FilterRule[]>([])
  return (
    <Drawer
      title={t.filterTitle}
      closeLabel={t.close}
      className="lf-surface lf-filters"
      open={open}
      onOpenChange={(value) => {
        if (value) setDraft(rules.length ? rules : [emptyRule])
        setOpen(value)
      }}
      description={t.filterHint}
      trigger={
        <Button variant="secondary" size="sm" aria-label={t.filter}>
          <SlidersHorizontal size={15} />
          {t.filter} {rules.length || ""}
        </Button>
      }
      footer={
        <div className="lf-row">
          <Button variant="ghost" onClick={() => setDraft([])}>
            {t.clearRules}
          </Button>
          <Button
            className="lf-right"
            onClick={() => {
              apply(draft.filter((rule) => rule.value.trim()))
              setOpen(false)
            }}
          >
            {t.apply}
          </Button>
        </div>
      }
    >
      <FilterBuilder
        legend={t.conditions}
        labels={t.filters}
        addLabel={t.add}
        fields={fields(t)}
        value={draft}
        onValueChange={setDraft}
      />
    </Drawer>
  )
}
type Listing = { t: Copy; rows: Trace[]; selected?: string; choose: (id: string) => void; scores: Scores }
function TraceGrid({ t, rows, selected, choose, scores }: Listing) {
  const [compact, compactView] = useState(false)
  useEffect(() => {
    const media = window.matchMedia("(max-width: 470px)")
    const update = () => compactView(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  const [sort, setSort] = useState<DataSort | null>(null)
  const max = Math.max(...rows.map((row) => row.duration), 1)
  const columns: TableColumn<Trace>[] = [
    {
      id: "trace",
      label: t.trace,
      value: (r) => r.name,
      sortable: true,
      render: (r) => (
        <button
          className="lf-name"
          data-id={r.id}
          aria-current={selected === r.id ? "true" : undefined}
          onClick={() => choose(r.id)}
        >
          {r.status === "Error" ? (
            <CircleAlert size={15} className="lf-red" />
          ) : (
            <CheckCircle2 size={15} className="lf-ok" />
          )}
          <span>{r.name}</span>
          <span className="lf-hidden">{t[r.status]}</span>
          <small>
            {r.time} · {r.id}
            {scores[r.id] && " · " + t[scores[r.id].rating]}
          </small>
        </button>
      ),
    },
    {
      id: "latency",
      label: t.latency,
      value: (r) => r.duration,
      sortable: true,
      render: (r) => (
        <span className="lf-delay">
          {seconds(r.duration)}
          <span aria-hidden>
            <i style={{ width: (r.duration / max) * 100 + "%" }} />
          </span>
        </span>
      ),
    },
    {
      id: "tokens",
      label: t.tokens,
      value: (r) => r.tokens,
      sortable: true,
      render: (r) => number(r.tokens),
    },
    { id: "cost", label: t.cost, value: (r) => r.cost, sortable: true, render: (r) => money(r.cost) },
  ]
  function activate(cell: Element) {
    const id = cell.closest("tr")?.querySelector<HTMLButtonElement>(".lf-name")?.dataset.id
    if (id) choose(id)
  }
  function key(e: KeyboardEvent) {
    if ((e.key === "Enter" || e.key === " ") && (e.target as Element).matches("td")) {
      e.preventDefault()
      activate(e.target as Element)
    }
  }
  return (
    <div
      className="lf-table"
      onKeyDown={key}
      onClick={(e) => {
        const target = e.target as Element
        if (!target.closest("button")) activate(target)
      }}
    >
      <DataGrid
        label={t.grid}
        className="lf-grid"
        rows={rows}
        columns={compact ? columns.filter((c) => c.id !== "tokens") : columns}
        sort={sort}
        onSortChange={setSort}
        selectable={false}
        resizable={false}
      />
    </div>
  )
}

function Metrics({ rows, t }: { t: Copy; rows: Trace[] }) {
  const data = summary(rows)
  return (
    <div className="lf-metrics">
      <MetricCard label={t.p95} value={rows.length ? seconds(data.p95) : "—"} />
      <MetricCard label={t.total} value={money(data.cost)} />
      <MetricCard label={t.tokens} value={number(data.tokens)} />
    </div>
  )
}

function useListing(locale: Locale) {
  const translated = localizedTraces("zh-CN")
  const traces = localizedTraces(locale)
  const [query, search] = useState("")
  const [rules, apply] = useState<FilterRule[]>([])
  const [quick, group] = useState("All")
  const [id, select] = useState("")
  const [notice, setNotice] = useState("")
  const [scores, setScores] = useState<Scores>({})
  const ratings = Object.fromEntries(Object.entries(scores).map(([id, s]) => [id, s.rating]))
  const ids = new Set(filterTraces(query, rules, ratings, translated).map((row) => row.id))
  const matches = traces.filter((row) => ids.has(row.id))
  const groups = {
    All: matches,
    Errors: matches.filter((t) => t.status === "Error"),
    Evaluated: matches.filter((t) => scores[t.id]),
  }
  const rows = groups[quick as keyof typeof groups]
  const trace = rows.find((t) => t.id === id) ?? rows[0]
  function reset() {
    setNotice("")
    search("")
    group("All")
    apply([])
  }
  function score(id: string, rating: Rating, note: string) {
    const visible = filterTraces(query, rules, { ...ratings, [id]: rating }, translated).some(
      (row) => row.id === id,
    )
    setNotice(visible ? "" : id)
    setScores((prev) => ({ ...prev, [id]: { rating, note } }))
    return visible
  }
  return {
    notice,
    setNotice,
    query,
    search,
    rules,
    apply,
    quick,
    group,
    groups,
    rows,
    trace,
    select,
    reset,
    score,
    scores,
  }
}

export function LangfuseCase({ locale = "en" }: { locale?: Locale } = {}) {
  const t = copy[locale]
  const state = useListing(locale)
  const { query, search, rules, apply, quick, group, groups, rows, trace, select, reset, score, scores } =
    state
  const [list, showList] = useState(false)
  const traceList = useRef<HTMLElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const show = list || !trace
  function choose(id: string) {
    if (!rows.some((r) => r.id === id)) reset()
    state.setNotice("")
    select(id)
    showList(false)
    requestAnimationFrame(() => {
      if (detail.current) detail.current.scrollTop = 0
      if (back.current?.offsetWidth) back.current.focus({ preventScroll: true })
    })
  }
  function toList(focusSearch = false) {
    showList(true)
    requestAnimationFrame(() => {
      if (focusSearch) field.current?.focus()
      else traceList.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus()
    })
  }
  function clear() {
    reset()
    field.current?.focus()
  }
  return (
    <div lang={locale} className="lf-case" data-panel={show ? "list" : "inspect"}>
      <header className="lf-nav lf-row">
        <div className="lf-brand lf-row">
          <span>
            <Layers3 size={19} />
          </span>
          Lumen
        </div>
        <span className="lf-project">Wayfinder</span>
        <span className="lf-local">{t.local}</span>
        <div className="lf-actions lf-right lf-row">
          <small className="lf-sim">{t.sim}</small>
          <Trends locale={locale} rows={rows} choose={choose} />
          {trace && (
            <>
              <Compare
                locale={locale}
                traces={localizedTraces(locale)}
                trace={trace}
                choose={choose}
                scores={scores}
              />
              <Evaluation
                locale={locale}
                trace={trace}
                saved={scores[trace.id]}
                save={(id, rating, note) => {
                  if (!score(id, rating, note)) toList(true)
                }}
              />
            </>
          )}
        </div>
      </header>
      <section ref={traceList} className="lf-list" aria-label={t.explorer}>
        <div className="lf-tools">
          <div className="lf-row lf-list-head">
            <Activity size={19} />
            <h2>{t.traces}</h2>
            <small role="status">{t.results(rows.length)}</small>
            {trace && (
              <Button className="lf-right lf-compact" variant="ghost" onClick={() => choose(trace.id)}>
                {t.inspect}
                <ArrowRight size={15} />
              </Button>
            )}
          </div>
          <Metrics t={t} rows={rows} />
          <div className="lf-row lf-search">
            <SearchField
              ref={field}
              size="sm"
              placeholder={t.search}
              clearLabel={t.clearSearch}
              aria-label={t.search}
              value={query}
              onValueChange={(v) => {
                state.setNotice("")
                search(v)
              }}
            />
            <Filters
              t={t}
              rules={rules}
              apply={(rules) => {
                state.setNotice("")
                apply(rules)
              }}
            />
          </div>
          <div role="status" className="lf-notice">
            {state.notice && t.hidden(t[scores[state.notice].rating], state.notice)}
          </div>
          <div className="lf-row lf-groups">
            {Object.entries(groups).map(([name, items]) => (
              <button
                key={name}
                aria-pressed={quick === name}
                onClick={() => {
                  state.setNotice("")
                  group(name)
                }}
              >
                {t[name as keyof typeof groups]}
                <span>{items.length}</span>
              </button>
            ))}
            {(rules.length > 0 || query || quick !== "All") && (
              <button className="lf-right" onClick={clear}>
                {t.clear}
              </button>
            )}
          </div>
        </div>
        {trace ? (
          <TraceGrid t={t} rows={rows} selected={trace.id} choose={choose} scores={scores} />
        ) : (
          <div className="lf-empty">
            <SearchX />
            <h3>{t.noMatches}</h3>
            <p>{t.tryAgain}</p>
            <Button variant="secondary" onClick={clear}>
              {t.reset}
            </Button>
          </div>
        )}
      </section>
      <div className="lf-inspect" ref={detail}>
        {trace ? (
          <>
            <div className="lf-compact lf-back">
              <Button ref={back} size="sm" variant="ghost" onClick={() => toList()}>
                <ArrowLeft size={15} />
                {t.traces}
              </Button>
              <small>{t.sim}</small>
            </div>
            <Inspector t={t} key={trace.id} trace={trace} evaluation={scores[trace.id]} />
          </>
        ) : (
          <div className="lf-empty">
            <Filter />
            <h3>{t.noTrace}</h3>
            <p>{t.noTraceHint}</p>
          </div>
        )}
      </div>
    </div>
  )
}
