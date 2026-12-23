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
import "./langfuse.css"
import "./inspector.css"

const fields = [
  { id: "name", label: "Trace name" },
  { id: "status", label: "Status" },
  { id: "model", label: "Model" },
  { id: "tool", label: "Tool" },
  { id: "rating", label: "Evaluation" },
]
const emptyRule: FilterRule = { field: "model", operator: "contains", value: "" }
function Filters({ rules, apply }: { rules: FilterRule[]; apply: (rules: FilterRule[]) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<FilterRule[]>([])
  return (
    <Drawer
      title="Filter traces"
      className="lf-surface lf-filters"
      open={open}
      onOpenChange={(value) => {
        if (value) setDraft(rules.length ? rules : [emptyRule])
        setOpen(value)
      }}
      description="Match all nonempty rules. Try atlas-pro for a model or ferry for a tool."
      trigger={
        <Button variant="secondary" size="sm" aria-label="Filters">
          <SlidersHorizontal size={15} />
          Filters {rules.length || ""}
        </Button>
      }
      footer={
        <div className="lf-row">
          <Button variant="ghost" onClick={() => setDraft([])}>
            Clear rules
          </Button>
          <Button
            className="lf-right"
            onClick={() => {
              apply(draft.filter((rule) => rule.value.trim()))
              setOpen(false)
            }}
          >
            Apply filters
          </Button>
        </div>
      }
    >
      <FilterBuilder legend="Conditions" fields={fields} value={draft} onValueChange={setDraft} />
    </Drawer>
  )
}
type Listing = { rows: Trace[]; selected?: string; choose: (id: string) => void; scores: Scores }
function TraceGrid({ rows, selected, choose, scores }: Listing) {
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
      label: "Trace",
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
          <span className="lf-hidden">{r.status}</span>
          <small>
            {r.time} · {r.id}
            {scores[r.id] && " · " + scores[r.id].rating}
          </small>
        </button>
      ),
    },
    {
      id: "latency",
      label: "Latency",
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
      label: "Tokens",
      value: (r) => r.tokens,
      sortable: true,
      render: (r) => number(r.tokens),
    },
    { id: "cost", label: "Cost", value: (r) => r.cost, sortable: true, render: (r) => money(r.cost) },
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
        label="Agent traces"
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

function Metrics({ rows }: { rows: Trace[] }) {
  const data = summary(rows)
  return (
    <div className="lf-metrics">
      <MetricCard label="P95 latency" value={rows.length ? seconds(data.p95) : "—"} />
      <MetricCard label="Total cost" value={money(data.cost)} />
      <MetricCard label="Tokens" value={number(data.tokens)} />
    </div>
  )
}

function useListing() {
  const [query, search] = useState("")
  const [rules, apply] = useState<FilterRule[]>([])
  const [quick, group] = useState("All")
  const [id, select] = useState("")
  const [notice, setNotice] = useState("")
  const [scores, setScores] = useState<Scores>({})
  const ratings = Object.fromEntries(Object.entries(scores).map(([id, s]) => [id, s.rating]))
  const matches = filterTraces(query, rules, ratings)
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
    const visible = filterTraces(query, rules, { ...ratings, [id]: rating }).some((row) => row.id === id)
    setNotice(visible ? "" : "Saved " + rating + " for " + id + ". Hidden by filters.")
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

export function LangfuseCase() {
  const state = useListing()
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
    <div className="lf-case" data-panel={show ? "list" : "inspect"}>
      <header className="lf-nav lf-row">
        <div className="lf-brand lf-row">
          <span>
            <Layers3 size={19} />
          </span>
          Lumen
        </div>
        <span className="lf-project">Wayfinder</span>
        <span className="lf-local">Langfuse-inspired · Local simulation</span>
        <div className="lf-actions lf-right lf-row">
          <small className="lf-sim">Local simulation</small>
          <Trends rows={rows} choose={choose} />
          {trace && (
            <>
              <Compare trace={trace} choose={choose} scores={scores} />
              <Evaluation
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
      <section ref={traceList} className="lf-list" aria-label="Trace explorer">
        <div className="lf-tools">
          <div className="lf-row lf-list-head">
            <Activity size={19} />
            <h2>Traces</h2>
            <small role="status">{rows.length} results</small>
            {trace && (
              <Button className="lf-right lf-compact" variant="ghost" onClick={() => choose(trace.id)}>
                Inspect
                <ArrowRight size={15} />
              </Button>
            )}
          </div>
          <Metrics rows={rows} />
          <div className="lf-row lf-search">
            <SearchField
              ref={field}
              size="sm"
              placeholder="Search traces"
              aria-label="Search traces"
              value={query}
              onValueChange={(v) => {
                state.setNotice("")
                search(v)
              }}
            />
            <Filters
              rules={rules}
              apply={(rules) => {
                state.setNotice("")
                apply(rules)
              }}
            />
          </div>
          <div role="status" className="lf-notice">
            {state.notice}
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
                {name}
                <span>{items.length}</span>
              </button>
            ))}
            {(rules.length > 0 || query || quick !== "All") && (
              <button className="lf-right" onClick={clear}>
                Clear
              </button>
            )}
          </div>
        </div>
        {trace ? (
          <TraceGrid rows={rows} selected={trace.id} choose={choose} scores={scores} />
        ) : (
          <div className="lf-empty">
            <SearchX />
            <h3>No matching traces</h3>
            <p>Try a different tool, model or evaluation.</p>
            <Button variant="secondary" onClick={clear}>
              Reset filters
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
                Traces
              </Button>
              <small>Local simulation</small>
            </div>
            <Inspector key={trace.id} trace={trace} evaluation={scores[trace.id]} />
          </>
        ) : (
          <div className="lf-empty">
            <Filter />
            <h3>No trace selected</h3>
            <p>Clear filters to inspect a run.</p>
          </div>
        )}
      </div>
    </div>
  )
}
