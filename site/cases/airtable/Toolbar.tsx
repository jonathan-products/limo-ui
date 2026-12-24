import { Button, SearchField, FilterBuilder, AdaptiveHeight } from "@limo-ui/react"
import { useRef, type RefObject } from "react"
import { ArrowUpDown, Bookmark, Columns3, Filter, Layers3, Plus, RotateCcw, Table2 } from "lucide-react"
import { channels, stages, type View, type Saved, type Story, visible } from "./model"
import type { Copy } from "./copy"

type Controls = {
  t: Copy
  view: View
  set: (patch: Partial<View>) => void
  saved: Saved[]
  current: Saved
  pick: (id: string) => void
  save: () => void
  rows: readonly Story[]
}
export function Sidebar({ t, saved, current, pick, save, rows, view, set }: Controls) {
  return (
    <aside className="at-sidebar">
      <h2>{t.views}</h2>
      <nav aria-label={t.views}>
        {saved.map((item) => {
          const Icon = item.settings.layout === "board" ? Columns3 : Table2
          return (
            <button
              key={item.id}
              type="button"
              aria-current={current.id === item.id ? "page" : undefined}
              onClick={() => pick(item.id)}
            >
              <Icon size={16} />
              <span>{item.name}</span> <small>{visible(rows, item.settings).length}</small>
            </button>
          )
        })}
      </nav>
      <button type="button" onClick={save}>
        <Plus size={16} />
        {t.manage}
      </button>
      <div className="at-progress">
        <h2>{t.status}</h2>
        {stages.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={view.stage === key}
            onClick={() => set({ stage: view.stage === key ? "" : key })}
          >
            <i data-tone={key} />
            {t[key]} <small>{rows.filter((r) => r.stage === key).length}</small>
          </button>
        ))}
      </div>
    </aside>
  )
}
type Props = Controls & {
  search: RefObject<HTMLInputElement | null>
  filters: boolean
  toggle: (open: boolean) => void
  add: () => void
  active: number
  reset: () => void
}
const sortFields = ["date", "title", "stage", "owner", "channel"] as const
export function Toolbar(props: Props) {
  const { t, saved, pick, current, view, set, save, filters, toggle, active, search, add, reset } = props
  const dirty = JSON.stringify(view) !== JSON.stringify(current.settings)
  const restored = useRef<HTMLButtonElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const board = view.layout === "board"
  const group = board && view.group === "none" ? "stage" : view.group
  return (
    <>
      <div className="at-titlebar">
        <div className="at-view">
          <h2 title={current.name}>{current.name}</h2>
          <select aria-label={t.views} value={current.id} onChange={(e) => pick(e.target.value)}>
            {saved.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {dirty && (
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              title={t.resetView}
              aria-label={t.resetView}
              onClick={() => {
                restored.current?.focus()
                pick(current.id)
              }}
            >
              <RotateCcw size={14} />
            </Button>
          )}
        </div>
        <div className="at-layout">
          {(["grid", "board"] as const).map((id) => {
            const Icon = id === "grid" ? Table2 : Columns3
            return (
              <button
                key={id}
                type="button"
                ref={current.settings.layout === id ? restored : undefined}
                aria-pressed={view.layout === id}
                onClick={() => set({ layout: id })}
              >
                <Icon size={15} />
                {t[id]}
              </button>
            )
          })}
        </div>
        <Button size="sm" variant="ghost" className="at-save" onClick={save}>
          <Bookmark size={15} />
          {t.save}
        </Button>
        <Button size="sm" className="at-main-action" onClick={add}>
          <Plus size={16} />
          {t.add}
        </Button>
      </div>
      <div className="at-tools">
        <Button
          size="sm"
          variant="ghost"
          ref={button}
          aria-expanded={filters}
          data-active={!!active || filters}
          onClick={() => toggle(!filters)}
          onKeyDown={(event) => {
            if (event.key === "Escape") toggle(false)
          }}
        >
          <Filter size={14} />
          <span>
            {!filters && active === 1 && (view.stage || view.channel)
              ? t[view.stage || (view.channel as Story["channel"])]
              : t.filter}
          </span>
          {(filters || active > 1 || view.rules.length > 0) && active > 0 && <b>{active}</b>}
        </Button>
        <label data-active={group !== "none"}>
          <Layers3 size={15} />
          <span>{group === "none" ? t.group : t[group]}</span>
          <select
            aria-label={board ? t.stack : t.group}
            value={group}
            onChange={(e) => set({ group: e.target.value as View["group"] })}
          >
            {!board && <option value="none">{t.none}</option>}
            {(["stage", "owner", "channel"] as const).map((f) => (
              <option key={f} value={f}>
                {t[f]}
              </option>
            ))}
          </select>
        </label>
        <label data-active={!!view.sort}>
          <ArrowUpDown size={15} />
          <span>
            {view.sort
              ? t[view.sort.column as (typeof sortFields)[number]] +
                (view.sort.direction === "ascending" ? " ↑" : " ↓")
              : t.sort}
          </span>
          <select
            aria-label={t.sort}
            value={view.sort ? view.sort.column + "-" + view.sort.direction : ""}
            onChange={(e) => {
              const [column, order] = e.target.value.split("-")
              set({
                sort: column
                  ? { column, direction: order === "ascending" ? "ascending" : "descending" }
                  : null,
              })
            }}
          >
            <option value="">{t.defaultSort}</option>
            {sortFields.map((f) => (
              <optgroup label={t[f]} key={f}>
                <option value={f + "-ascending"}>
                  {t[f]} · {t.up}
                </option>
                <option value={f + "-descending"}>
                  {t[f]} · {t.down}
                </option>
              </optgroup>
            ))}
          </select>
        </label>
        <SearchField
          ref={search}
          size="sm"
          aria-label={t.search}
          placeholder={t.search}
          clearLabel={t.clear}
          value={view.search}
          onValueChange={(search) => set({ search })}
        />
      </div>
      <AdaptiveHeight>
        {filters && (
          <div
            className="at-filters"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                toggle(false)
                button.current?.focus()
              }
            }}
          >
            <div>
              <select
                aria-label={t.filterStage}
                value={view.stage}
                onChange={(e) => set({ stage: e.target.value as View["stage"] })}
              >
                <option value="">{t.allStage}</option>
                {stages.map((s) => (
                  <option key={s} value={s}>
                    {t[s]}
                  </option>
                ))}
              </select>
              <select
                aria-label={t.filterChannel}
                value={view.channel}
                onChange={(e) => set({ channel: e.target.value as View["channel"] })}
              >
                <option value="">{t.allChannel}</option>
                {channels.map((s) => (
                  <option key={s} value={s}>
                    {t[s]}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="ghost" onClick={reset}>
                {t.reset}
              </Button>
            </div>
            <FilterBuilder
              legend={t.more}
              fields={[
                { id: "title", label: t.title },
                { id: "owner", label: t.owner },
              ]}
              value={view.rules}
              onValueChange={(rules) => set({ rules })}
            />
          </div>
        )}
      </AdaptiveHeight>
    </>
  )
}
