import { useLayoutEffect, useReducer, useRef, useState } from "react"
import { Button, EmptyState, SearchField, Segmented, Select } from "@limo-ui/react"
import {
  Activity,
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Inbox,
  Radio,
  RotateCcw,
  Users,
} from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import {
  collect,
  initial,
  reducer,
  scoped,
  stamp,
  users,
  type RangeKey,
  type Group,
  type Workspace,
  type Action,
} from "./telemetry"
import { versions } from "./events"
import { Impact } from "./Impact"
import { words, type Words } from "./words"
import "./sentry.css"
import "./evidence.css"

type Desk = { t: Words; state: Workspace }
function Queue({
  groups,
  current,
  t,
  state,
  choose,
}: { groups: Group[]; current?: Group; choose: (g: Group) => void } & Desk) {
  return (
    <div className="fl-queue">
      {groups.map((g) => {
        const { issue: i, events } = g,
          record = state.records[i.id]
        return (
          <Button variant="ghost" key={i.id} aria-pressed={current === g} onClick={() => choose(g)}>
            <span className="fl-row fl-caption">
              <span className="fl-key">{i.id}</span>
              <span className="fl-status" data-status={record.status}>
                {t[record.status]}
              </span>
              <time>{stamp(events[0].time).slice(0, 11)}</time>
            </span>
            <strong>{i.type}</strong>
            <span className="fl-message">{i.message}</span>
            <span className="fl-row fl-meta">
              <span>{i.frames[0].fn}</span>
              <Activity size={13} />
              {events.length}
              <Users size={13} />
              {users(events)}
            </span>
          </Button>
        )
      })}
    </div>
  )
}
function Header({
  t,
  range,
  release,
  change,
}: {
  t: Words
  range: RangeKey
  release: string
  change: (r: RangeKey, v: string) => void
}) {
  return (
    <header className="fl-row fl-top">
      <div className="fl-row fl-brand">
        <i>
          <Activity size={19} />
        </i>
        Faultline
      </div>
      <span className="fl-row fl-location">
        <ChevronRight size={14} />
        box-office <ChevronRight size={14} />
        {t.env}
      </span>
      <small className="fl-row">
        <Radio size={14} />
        {t.simulation}
      </small>
      <Select
        aria-label={t.release}
        size="sm"
        value={release}
        options={["all", ...versions].map((value) => ({
          value,
          label: value === "all" ? t.versions : value,
        }))}
        onValueChange={(v) => change(range, v)}
      />
      <Select
        aria-label={t.range}
        size="sm"
        value={range}
        options={[
          ["1h", t.hour],
          ["24h", t.day],
          ["7d", t.week],
        ].map(([value, label]) => ({
          value,
          label: (
            <span className="fl-row">
              <Clock3 size={14} />
              {label}
            </span>
          ),
        }))}
        onValueChange={(v) => change(v as RangeKey, release)}
      />
    </header>
  )
}
function filterGroups(groups: Group[], state: Workspace, filter: string, query: string, recent: boolean) {
  const needle = query.trim().toLowerCase()
  const filtered = groups.filter(({ issue: i }) => {
    const r = state.records[i.id]
    const closed = r.status === "resolved" || r.status === "ignored"
    return (
      (filter === "all" || (filter === "closed") === closed) &&
      [
        i.id,
        i.type,
        i.message,
        i.route,
        ...i.frames.flatMap((f) => [f.file, f.fn]),
        words.en[r.team],
        words["zh-CN"][r.team],
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    )
  })
  return recent ? filtered.sort((a, b) => b.events[0].time - a.events[0].time) : filtered
}
export function SentryCase({ locale }: { locale?: Locale }) {
  const site = useLocale(),
    lang = locale ?? site.locale,
    t = words[lang]
  const [state, dispatch] = useReducer(reducer, undefined, initial)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [recent, setRecent] = useState(false)
  const [range, setRange] = useState<RangeKey>("24h")
  const [release, setRelease] = useState("all")
  const [id, select] = useState("BOX-184")
  const [list, setList] = useState(false)
  const [notice, notify] = useState<Action["type"] | "">("")
  const mainAction = useRef<HTMLButtonElement>(null)
  const focusStatusAction = useRef(false)
  useLayoutEffect(() => {
    // Finish the handoff with this commit. A later frame could steal the next Enter.
    if (!focusStatusAction.current) return
    focusStatusAction.current = false
    mainAction.current?.focus()
  }, [state])
  const details = useRef<HTMLElement>(null),
    search = useRef<HTMLInputElement>(null)
  const groups = filterGroups(
    collect(scoped(state.events, range, release, state.clock)),
    state,
    filter,
    query,
    recent,
  )
  const group = groups.find((g) => g.issue.id === id) ?? groups[0]
  const current = group && state.records[group.issue.id]
  const closed = current && (current.status === "ignored" || current.status === "resolved")
  function change(r: RangeKey, v: string) {
    if (group) select(group.issue.id)
    setRange(r)
    setRelease(v)
    notify("")
    if (details.current) details.current.scrollTop = 0
  }
  function choose(g: Group) {
    select(g.issue.id)
    setList(false)
    notify("")
    requestAnimationFrame(() => {
      if (details.current) {
        details.current.scrollTop = 0
        details.current.focus({ preventScroll: true })
      }
    })
  }
  function clear() {
    setQuery("")
    setFilter("all")
    change("24h", "all")
    select("BOX-184")
    setList(false)
    requestAnimationFrame(() => details.current?.focus({ preventScroll: true }))
  }
  function act(a: Action) {
    dispatch(a)
    notify(a.type)
    if (a.type === "repair") return
    select(a.id)
    if (a.type === "simulate" && release !== "all" && release !== versions[0]) setRelease("all")
    if (
      a.type === "ignore" ||
      a.type === "resolve" ||
      a.type === "restore" ||
      (a.type === "simulate" && current?.status === "resolved")
    ) {
      setFilter("all")
      if (a.type !== "simulate") focusStatusAction.current = true
    }
    if (a.type === "assign" && query.trim()) {
      const records = { ...state.records, [a.id]: { ...state.records[a.id], team: a.team } }
      if (!filterGroups([group], { ...state, records }, filter, query, false).length) setQuery("")
    }
  }
  const empty = (
    <EmptyState
      title={t.empty}
      description={t.emptyHint}
      action={<Button onClick={clear}>{t.clear}</Button>}
    />
  )
  return (
    <div className="fl-case" lang={lang}>
      <div className="fl-layout" data-list={list}>
        <Header {...{ t, range, release, change }} />
        <aside aria-label={t.issues}>
          <div className="fl-tools">
            <div className="fl-row">
              <Inbox size={18} />
              <h2>{t.issues}</h2>
              <b>{groups.length}</b>
              <Button
                variant="ghost"
                size="sm"
                aria-label={(recent ? t.recent : t.volume) + " · " + t.sort}
                aria-pressed={recent}
                onClick={() => setRecent(!recent)}
              >
                <ArrowUpDown size={14} />
                {recent ? t.recent : t.volume}
              </Button>
            </div>
            <SearchField
              size="sm"
              ref={search}
              aria-label={t.query}
              placeholder={t.search}
              maxLength={120}
              value={query}
              onValueChange={(v) => {
                setQuery(v)
                notify("")
              }}
            />
            <Segmented
              aria-label={t.filter}
              value={filter}
              onValueChange={(v) => {
                setFilter(v)
                notify("")
              }}
              options={["all", "active", "closed"].map((value) => ({
                value,
                label: t[value as "all" | "active" | "closed"],
              }))}
            />
          </div>
          {groups.length ? (
            <Queue {...{ groups, current: group, t, state, choose }} />
          ) : list ? (
            empty
          ) : null}
          <footer>
            {t.product} · {t.simulation}
          </footer>
        </aside>
        <section className="fl-detail" tabIndex={-1} ref={details} aria-label={t.details}>
          <div className="fl-row fl-mobile">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setList(true)
                requestAnimationFrame(() => search.current?.focus())
              }}
            >
              <ArrowLeft size={15} />
              {t.back}
            </Button>
            <small>{t.simulation}</small>
          </div>
          {group ? (
            <div className="fl-content">
              <div className="fl-row fl-head">
                <span className="fl-key">{group.issue.id}</span>
                <span className="fl-status" data-status={state.records[group.issue.id].status}>
                  {t[state.records[group.issue.id].status]}
                </span>
                <div className="fl-row fl-actions">
                  {!closed && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => act({ id: group.issue.id, type: "ignore" })}
                    >
                      {t.ignore}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    ref={mainAction}
                    variant={closed ? "secondary" : "accent"}
                    onClick={() => act({ id: group.issue.id, type: closed ? "restore" : "resolve" })}
                  >
                    {closed ? (
                      <>
                        <RotateCcw size={15} />
                        {t.restore}
                      </>
                    ) : (
                      <>
                        <Check size={15} />
                        {t.resolve}
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <h1 className="fl-row">
                <CircleAlert size={23} />
                {group.issue.type}
              </h1>
              <p className="fl-error">{group.issue.message}</p>
              <div className="fl-row fl-ops">
                <Select
                  size="sm"
                  aria-label={t.team}
                  value={state.records[group.issue.id].team}
                  options={(["nobody", "checkout", "catalog", "platform"] as const).map((value) => ({
                    value,
                    label: (
                      <span className="fl-row">
                        <Users size={14} />
                        {t[value]}
                      </span>
                    ),
                  }))}
                  onValueChange={(team) =>
                    act({
                      type: "assign",
                      id: group.issue.id,
                      team: team as (typeof state.records)[string]["team"],
                    })
                  }
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => act({ type: "simulate", id: group.issue.id })}
                >
                  <Radio size={15} />
                  {t.simulate}
                </Button>
                <small role="status">
                  {notice && (
                    <span key={state.clock}>
                      {notice === "repair" ? t.progress : t[current.history[0].action]}
                      {notice === "assign"
                        ? " · " + t[current.team]
                        : notice === "simulate"
                          ? " · " + versions[0]
                          : ""}
                    </span>
                  )}
                </small>
              </div>
              <Impact
                key={group.issue.id}
                {...{ group, t, state, range, act, release }}
                filterRelease={(v) => {
                  select(group.issue.id)
                  setRelease(v)
                  notify("")
                }}
              />
            </div>
          ) : !list ? (
            empty
          ) : null}
        </section>
      </div>
    </div>
  )
}
