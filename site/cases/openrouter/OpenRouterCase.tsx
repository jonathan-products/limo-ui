import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react"
import { Button, Dialog, Input, UsageBudget } from "@limo-ui/react"
import { Activity as Pulse, Layers, Pencil, Route, Wallet } from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { initial, money, sum, type Config, type RecordItem } from "./engine"
import { parseLimit, parseTokens, reducer, startState, view, type Sort } from "./control"
import { copy } from "./copy"
import { Catalog } from "./Catalog"
import { RoutePanel } from "./RoutePanel"
import { Activity, useActivityFilters } from "./Activity"
import "./boreal.css"

function useLab(locale: Locale) {
  const [s, send] = useReducer(reducer, undefined, startState)
  const [config, setConfig] = useState(initial)
  const [input, setInput] = useState(String(initial.input))
  const [output, setOutput] = useState(String(initial.output))
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("default")
  const [panel, setPanel] = useState<"catalog" | "route" | "activity">("catalog")
  const reveal = useRef<"receipt" | "edit" | null>(null)
  const controls = useActivityFilters()
  const [selected, select] = useState(s.records.at(-1)!.id)
  const [editing, edit] = useState(false)
  const busy = !!s.active
  const dismiss = () => send({ type: "dismiss" })
  const update = (patch: Partial<Config>) => {
    dismiss()
    setConfig({ ...config, ...patch })
  }
  const changeTokens = (key: "input" | "output", value: string) => {
    if (key === "input") setInput(value)
    else setOutput(value)
    update({ [key]: parseTokens(value) ?? 0 })
  }
  const replace = (next: Config) => {
    setInput(String(next.input))
    setOutput(String(next.output))
    update({ ...next, limit: config.limit })
  }
  const load = (r: RecordItem, retry = false) => {
    const next: Config = { ...r.config, limit: config.limit, fault: retry ? "none" : r.config.fault }
    replace(next)
    if (!retry) reveal.current = "edit"
    setPanel("route")
    if (retry) send({ type: "begin", config: next })
  }
  useEffect(() => {
    if (!s.active) return
    const id = s.active.id
    select(id)
    const handle = window.setInterval(() => send({ type: "tick", id }), 850)
    return () => window.clearInterval(handle)
  }, [s.active])
  return {
    locale,
    t: copy[locale],
    config,
    update,
    input,
    output,
    changeTokens,
    replace,
    valid: !!(config.input && config.output),
    query,
    setQuery,
    sort,
    setSort,
    panel,
    setPanel,
    selected,
    select,
    reveal,
    controls,
    inspect: (item: RecordItem) => {
      controls.reveal(item)
      reveal.current = "receipt"
      select(item.id)
      setPanel("activity")
    },
    editing,
    edit,
    load,
    records: s.records,
    spent: sum(s.records),
    busy,
    item: view(s),
    dismiss,
    run: () => {
      setPanel("route")
      send({ type: "begin", config })
    },
    stop: () => send({ type: "stop" }),
  }
}
export type Lab = ReturnType<typeof useLab>

function Budget({ lab }: { lab: Lab }) {
  const { t, config, spent, editing, edit, update } = lab
  const [draft, setDraft] = useState("")
  const value = parseLimit(draft)
  return (
    <Dialog
      className="br-modal"
      open={editing}
      onOpenChange={(open) => {
        if (open) setDraft(money(config.limit).slice(1))
        edit(open)
      }}
      title={t.budget}
      description={t.limitHelp}
      trigger={
        <button
          className="br-wallet"
          disabled={lab.busy}
          aria-label={t.edit + " · " + t.budget + " " + money(spent) + " / " + money(config.limit)}
          title={t.edit}
        >
          <Wallet size={17} />
          <span>{t.budget}</span>
          <strong data-over={spent > config.limit}>
            {money(spent)} / {money(config.limit)}
          </strong>
          <Pencil size={13} />
          <span aria-hidden className="br-balance">
            <i
              style={{
                width: Math.min(100, (100 * spent) / Math.max(1, config.limit)) + "%",
                background: spent > config.limit ? "var(--br-red)" : undefined,
              }}
            />
          </span>
        </button>
      }
    >
      <UsageBudget label={t.billing} used={spent} limit={config.limit} format={money} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (value !== null) {
            update({ limit: value })
            edit(false)
          }
        }}
      >
        <label>
          {t.amount}
          <Input inputMode="decimal" value={draft} onValueChange={setDraft} aria-invalid={value === null} />
        </label>
        <p role="status">{value === null ? t.limitError : t.newLimit + " · " + money(value - spent)}</p>
        <div className="br-actions">
          <Button variant="secondary" onClick={() => edit(false)}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={value === null}>
            {t.save}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
function TopBar({ lab }: { lab: Lab }) {
  const { t, panel, setPanel, busy, item } = lab
  return (
    <header className="br-head">
      <div className="br-frame">
        <div className="br-brand">
          <Layers size={22} strokeWidth={2.5} />
          Boreal
        </div>
        <nav aria-label="Boreal">
          <button aria-pressed={panel !== "activity"} onClick={() => setPanel(item ? "route" : "catalog")}>
            <Route size={16} />
            {t.lab}
          </button>
          <button aria-pressed={panel === "activity"} disabled={busy} onClick={() => setPanel("activity")}>
            <Pulse size={16} />
            {t.activity}
          </button>
        </nav>
        <small>{t.brand}</small>
        <span className="br-local">{t.fixture}</span>
      </div>
    </header>
  )
}
export function OpenRouterCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  const lab = useLab(locale ?? site.locale)
  const { t, panel, setPanel, records, busy, selected, select, load, config } = lab
  const scroll = useRef<HTMLDivElement>(null)
  const receiptId = lab.item?.id
  useLayoutEffect(() => {
    const root = scroll.current
    if (!root) return
    if (panel === "activity" && lab.reveal.current === "receipt") {
      lab.reveal.current = null
      const details = root.querySelector<HTMLElement>(".br-log-detail")
      details?.focus({ preventScroll: true })
      if (
        details &&
        details.getBoundingClientRect().top > root.getBoundingClientRect().top + root.clientHeight / 2
      ) {
        details.scrollIntoView({ block: "start" })
      } else root.scrollTop = 0
    } else if (receiptId || panel === "activity") root.scrollTop = 0
  }, [panel, receiptId, lab.reveal])
  useLayoutEffect(() => {
    const root = scroll.current
    if (!root || panel === "activity") return
    root.scrollTop = 0
    if (panel === "route" && lab.reveal.current === "edit") {
      lab.reveal.current = null
      const order = root.querySelector<HTMLElement>(".br-route-top h3")
      order?.focus({ preventScroll: true })
      order?.scrollIntoView?.({ block: "nearest" })
    }
  }, [panel, lab.reveal])
  return (
    <div className="br-app" lang={lab.locale}>
      <TopBar lab={lab} />
      <div className="br-scroll" ref={scroll}>
        <div className="br-frame br-main">
          <div className="br-intro">
            <div>
              <h2>{panel === "activity" ? t.activity : t.title}</h2>
              <p>
                <span className="br-mobile-note">
                  {t.brand} · {t.fixture}
                  <br />
                </span>
                {t.feeNote}
              </p>
            </div>
            <Budget lab={lab} />
          </div>
          {panel === "activity" ? (
            <Activity
              locale={lab.locale}
              controls={lab.controls}
              records={records}
              selected={selected}
              select={select}
              restore={load}
              retry={(r) => load(r, true)}
              limit={config.limit}
              busy={busy}
            />
          ) : (
            <>
              <div className="br-mode">
                <button aria-pressed={panel === "catalog"} onClick={() => setPanel("catalog")}>
                  {t.catalog}
                </button>
                <button aria-pressed={panel === "route"} onClick={() => setPanel("route")}>
                  {t.route} · {config.queue.length}
                </button>
              </div>
              <div className="br-layout" data-panel={panel}>
                <Catalog lab={lab} />
                <RoutePanel lab={lab} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
