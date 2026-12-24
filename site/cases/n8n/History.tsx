import { useRef, useState } from "react"
import { Button, SearchField, Drawer } from "@limo-ui/react"
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  History as Clock,
  CircleAlert,
  CircleCheck,
  CircleStop,
  CircleDashed,
  Timer,
  Inbox,
  SearchX,
} from "lucide-react"
import { elapsed, type Run } from "./engine"
import { seconds, stamp, type Copy } from "./copy"

const icons = {
  failed: CircleAlert,
  success: CircleCheck,
  stopped: CircleStop,
  running: Timer,
  empty: Inbox,
  waiting: CircleDashed,
  skipped: CircleDashed,
}
export function StatusIcon({ status }: { status: keyof typeof icons }) {
  const Icon = icons[status]
  return <Icon size={16} aria-hidden data-state={status} />
}
export function useHistoryFilters() {
  const [query, search] = useState("")
  const [status, filter] = useState("all")
  const [asc, reverse] = useState(false)
  return { query, search, status, filter, asc, reverse }
}

type Props = {
  filters: ReturnType<typeof useHistoryFilters>
  t: Copy
  runs: readonly Run[]
  active: string
  choose: (id: string) => void
  compact: boolean
}
export function History({ t, runs, active, choose, compact, filters }: Props) {
  const [open, toggle] = useState(false)
  const { query, search, status, filter, asc, reverse } = filters
  const field = useRef<HTMLInputElement>(null)
  const matched = runs.filter(
    (run) =>
      (status === "all" || run.status === status) &&
      run.id.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const visible = asc ? [...matched].reverse() : matched
  const Sort = asc ? ArrowUpNarrowWide : ArrowDownWideNarrow
  function reset() {
    search("")
    filter("all")
    field.current?.focus()
  }
  const list = (
    <section className="sw-history" aria-label={t.history}>
      <div className="sw-filters">
        {!compact && (
          <h2>
            {t.history} <span>{matched.length}</span>
          </h2>
        )}
        <SearchField
          ref={field}
          size="sm"
          value={query}
          onValueChange={search}
          aria-label={t.find}
          placeholder={t.find}
          clearLabel={t.clear}
        />
        <div className="sw-row">
          <select aria-label={t.filter} value={status} onChange={(e) => filter(e.target.value)}>
            {(["all", "failed", "success", "empty", "stopped", "running"] as const).map((s) => (
              <option key={s} value={s}>
                {t[s]}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="ghost"
            aria-label={asc ? t.sortDesc : t.sortAsc}
            title={asc ? t.sortDesc : t.sortAsc}
            onClick={() => reverse(!asc)}
          >
            <Sort size={16} />
          </Button>
        </div>
      </div>
      <div className="sw-runs">
        {visible.length ? (
          visible.map((run) => (
            <button
              key={run.id}
              type="button"
              aria-current={active === run.id || undefined}
              onClick={() => {
                choose(run.id)
                toggle(false)
              }}
            >
              <StatusIcon status={run.status} />
              <strong>{run.id}</strong>
              <span>{seconds(elapsed(run))}</span>
              <span>
                {stamp(run.time)} · {t[run.trigger]}
              </span>
              <span className="sw-sr">{t[run.status]}</span>
            </button>
          ))
        ) : (
          <div className="sw-empty">
            <SearchX size={21} />
            {t.noResults}
            <Button size="sm" variant="secondary" onClick={reset}>
              {t.clearFilters}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
  return compact ? (
    <Drawer
      className="sw-overlay sw-drawer"
      title={t.history}
      closeLabel={t.close}
      open={open}
      onOpenChange={toggle}
      trigger={
        <Button variant="secondary" size="sm" aria-label={t.history}>
          <Clock size={16} />
        </Button>
      }
    >
      {list}
    </Drawer>
  ) : (
    list
  )
}
