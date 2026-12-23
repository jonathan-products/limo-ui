import { useRef, useState } from "react"
import { BookOpen, Undo2, Redo2, SearchX } from "lucide-react"
import { BulkActionBar, Button } from "@limo-ui/react"
import { useLocale, type Locale } from "../../i18n"
import { copy } from "./copy"
import { initial, presets, base, step, visible, update, type Story, type View, type Saved } from "./model"
import { Stories } from "./Stories"
import { Sidebar, Toolbar } from "./Toolbar"
import { EditPanel, ViewPanel } from "./Panels"
import "./atlas.css"
import "./stories.css"

type Notice = "changed" | "saved" | "created" | "removed" | "undone" | "redone"
type Panel = { kind: "views" | "edit"; open: boolean; records: Story[]; key: number }

export function AirtableCase({ locale: override }: { locale?: Locale } = {}) {
  const site = useLocale()
  const locale = override ?? site.locale
  const t = copy[locale]
  const [db, write] = useState(initial)
  const [view, display] = useState<View>(base)
  const [chosen, choose] = useState("library")
  const [custom, store] = useState<Saved[]>([])
  const [selected, select] = useState<string[]>([])
  const [filters, toggle] = useState(false)
  const [panel, show] = useState<Panel>()
  const [notice, notify] = useState<Notice>()
  const [hidden, warn] = useState(0)
  const [revision, refresh] = useState(0)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const counter = useRef(0)
  const saved = [
    ...Object.entries(presets).map(([id, settings]) => ({
      id,
      name: t[id as keyof typeof presets],
      settings,
    })),
    ...custom,
  ]
  const current = saved.find((v) => v.id === chosen)!
  const rows = visible(db.rows, view, locale)
  const active = Number(!!view.stage) + Number(!!view.channel) + view.rules.length
  const marked = rows.filter((r) => selected.includes(r.id))
  function showView(next: View) {
    display(next)
    const kept = visible(db.rows, next, locale)
    select(next.layout === "board" ? [] : selected.filter((id) => kept.some((r) => r.id === id)))
    notify(undefined)
    warn(0)
  }
  function pick(id: string) {
    const target = saved.find((item) => item.id === id)!
    choose(id)
    showView(target.settings)
    select([])
    toggle(false)
  }
  function reset() {
    showView({ ...view, stage: "", channel: "", search: "", rules: [] })
    search.current?.focus()
  }
  function open(records: Story[], from = document.activeElement as HTMLElement) {
    opener.current = from
    show((prev) => ({
      kind: records.length ? "edit" : "views",
      records,
      open: true,
      key: (prev?.key ?? 0) + 1,
    }))
  }
  function close() {
    show((prev) => (prev ? { ...prev, open: false } : prev))
  }
  function apply(ids: string[], patch: Partial<Story>) {
    const next = update(db, ids, patch)
    if (next === db) return
    const after = visible(next.rows, view, locale)
    const missing = (ids.length ? ids : [next.rows[0].id]).filter(
      (id) => !after.some((row) => row.id === id),
    ).length
    const regroup = view.layout === "grid" && view.group !== "none" && view.group in patch
    if (missing) {
      refresh(revision + 1)
    }
    if ((missing || regroup) && !panel?.open) heading.current?.focus()
    write(next)
    warn(missing)
    select([])
    notify(ids.length ? "changed" : "created")
  }
  function travel(dir: "undo" | "redo") {
    const next = step(db, dir)
    if (next === db) return
    write(next)
    select([])
    notify(dir === "undo" ? "undone" : "redone")
    warn(0)
    heading.current?.focus()
  }
  const controls = {
    t,
    view,
    set: (patch: Partial<View>) => showView({ ...view, ...patch }),
    saved,
    current,
    pick,
    save: () => open([]),
    rows: db.rows,
  }
  const surface = {
    t,
    locale,
    open: !!panel?.open,
    close,
    origin: {
      get current() {
        return opener.current?.isConnected && opener.current !== document.body
          ? opener.current
          : heading.current
      },
    },
  }
  return (
    <div
      className="at-case"
      lang={locale}
      onKeyDown={(e) => {
        if (
          panel?.open ||
          e.nativeEvent.isComposing ||
          !(e.metaKey || e.ctrlKey) ||
          e.altKey ||
          !["z", "y"].includes(e.key.toLowerCase())
        )
          return
        if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return
        e.preventDefault()
        travel(e.shiftKey || e.key.toLowerCase() === "y" ? "redo" : "undo")
      }}
    >
      <header className="at-header">
        <span className="at-emblem">
          <BookOpen size={20} />
        </span>
        <h1 tabIndex={-1} ref={heading}>
          Atlas <span>{t.workspace}</span>
        </h1>
        <small>{t.local}</small>
        <div>
          {(["undo", "redo"] as const).map((dir) => {
            const Icon = dir === "undo" ? Undo2 : Redo2
            return (
              <Button
                key={dir}
                title={t[dir]}
                aria-label={t[dir]}
                iconOnly
                size="sm"
                variant="ghost"
                disabled={!(dir === "undo" ? db.past : db.future).length}
                onClick={() => travel(dir)}
              >
                <Icon size={17} />
              </Button>
            )
          })}
        </div>
      </header>
      <Sidebar {...controls} />
      <div className="at-main">
        <Toolbar
          {...controls}
          active={active}
          filters={filters}
          toggle={toggle}
          search={search}
          reset={reset}
          add={() =>
            open([
              {
                id: "",
                title: "",
                stage: view.stage || "draft",
                owner: "Nia",
                channel: view.channel || "journal",
                date: "2027-04-19",
              },
            ])
          }
        />
        <BulkActionBar
          count={marked.length}
          actions={[{ id: "batch", label: t.bulk, onSelect: () => open(marked) }]}
          onClear={() => {
            select([])
            heading.current?.focus()
          }}
        />
        {rows.length ? (
          <Stories
            key={revision}
            locale={locale}
            t={t}
            rows={rows}
            view={view}
            selected={selected}
            select={select}
            set={controls.set}
            edit={(row, from) => open([row], from)}
            change={(id, patch) => apply([id], patch)}
          />
        ) : (
          <div className="at-empty">
            <SearchX size={28} />
            <strong>{t.noData}</strong>
            <p>{hidden ? t.filtered(hidden) : t.hint}</p>
            {!!hidden && db.past.length > 0 && (
              <Button size="sm" className="at-main-action" onClick={() => travel("undo")}>
                <Undo2 size={15} />
                {t.restore}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={reset}>
              {t.reset}
            </Button>
          </div>
        )}
        <footer className="at-foot">
          <span>{t.count(rows.length)}</span>
          {view.layout === "grid" && rows.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              disabled={marked.length === rows.length}
              onClick={() => select(rows.map((r) => r.id))}
            >
              {t.all}
            </Button>
          )}
          <span role="status">
            {notice
              ? t[notice] + (hidden ? " · " + t.hidden : "")
              : t.published(rows.filter((r) => r.stage === "live").length, rows.length)}
          </span>
        </footer>
      </div>
      {panel?.kind === "views" && (
        <ViewPanel
          key={panel.key}
          {...surface}
          saved={saved}
          current={current}
          pick={(id) => {
            pick(id)
            close()
          }}
          remove={(id) => {
            store(custom.filter((v) => v.id !== id))
            pick("library")
            notify("removed")
            close()
          }}
          save={(name) => {
            const id = "custom" + ++counter.current
            store([...custom, { id, name, settings: view }])
            choose(id)
            warn(0)
            notify("saved")
            close()
          }}
        />
      )}
      {panel?.kind === "edit" && (
        <EditPanel
          {...surface}
          key={panel.key}
          records={panel.records}
          save={(patch) => {
            apply(panel.records.map((r) => r.id).filter(Boolean), patch)
            close()
          }}
        />
      )}
    </div>
  )
}
