import { DataGrid, InlineEdit, KanbanBoard, type TableColumn } from "@limo-ui/react"
import { CalendarDays, Expand, ArrowUpRight } from "lucide-react"
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react"
import type { Locale } from "../../i18n"
import type { Copy } from "./copy"
import { headline, groupRows, rank, check, options, type View, type Story, type Stack } from "./model"

export function Cover({ id }: { id: string }) {
  const n = (Number(id.slice(1)) || 1) - 1
  return (
    <svg
      className="at-cover"
      viewBox="0 0 80 48"
      aria-hidden="true"
      data-cover={n % 6}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="80" height="48" fill="var(--at-sky)" />
      <circle cx={n % 2 ? 56 : 24} cy={13 + (n % 8)} r="9" fill="var(--at-sun)" />
      <path
        d={n % 2 ? "M0 35L15 14L28 25L37 12L65 33L80 20V48H0Z" : "M0 30Q19 17 37 28T80 12V48H0Z"}
        fill="var(--at-mid)"
      />
      <path d="M0 34H80V48H0Z" fill="var(--at-sky)" />
      <path d="M0 39H30M16 44H37M58 37H72" stroke="var(--at-sun)" strokeWidth="1.5" />
      {n % 7 === 6 ? (
        <path
          d="M0 42L15 30L32 44L42 37L68 43L80 40V48H0ZM33 33H46L44 36H36ZM39 32V18L33 32ZM41 32V20L46 32Z"
          fill="var(--at-land)"
        />
      ) : n % 7 === 5 ? (
        <path
          d="M0 48V41H9V26L15 19L21 26V35H30V17L32 13L34 17V35H56V29L64 22L72 29V41H80V48Z"
          fill="var(--at-land)"
        />
      ) : n % 7 === 4 ? (
        <path
          d="M0 48V39L12 36L13 19H15L16 35L31 42L54 39L58 14H60L61 38L80 31V48ZM9 29L14 13L20 29ZM50 28L59 6L69 28Z"
          fill="var(--at-land)"
        />
      ) : n % 3 === 0 ? (
        <path d="M80 48H15L46 32H53L55 13H53L59 7L65 13H63L65 33L80 30Z" fill="var(--at-land)" />
      ) : n % 3 === 1 ? (
        <path
          d="M0 14L9 19V28L20 22V16L22 13L24 16V22L39 32V37L0 44ZM80 28L65 38L58 48H80Z"
          fill="var(--at-land)"
        />
      ) : (
        <path d="M0 38L9 34L5 34L12 19L20 32H15L37 48H0ZM80 22L68 34L44 43V48H80Z" fill="var(--at-land)" />
      )}
    </svg>
  )
}
type Props = {
  locale: Locale
  t: Copy
  view: View
  rows: readonly Story[]
  selected: string[]
  select: (ids: string[]) => void
  set: (patch: Partial<View>) => void
  edit: (story: Story, from: HTMLElement) => void
  change: (id: string, patch: Partial<Story>) => void
}
function label(value: string, t: Copy) {
  if (value === "none" || value === "Nia" || value === "Sam" || value === "Theo" || value === "Yuna")
    return value
  return t[value as Story["stage"] | Story["channel"]]
}
function dateLabel(row: Story, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(row.date + "T00:00:00Z"))
}
function Picker({ field, row, props }: { field: Stack; row: Story; props: Props }) {
  const { t, locale, change } = props
  const value = row[field]
  return (
    <label className={"at-cell at-" + field} data-tone={value}>
      {field === "owner" && <i>{row.owner[0]}</i>}
      <span>{label(value, t)}</span>
      <select
        aria-label={t[field] + " · " + headline(row, locale)}
        value={value}
        onChange={(e) => change(row.id, { [field]: e.target.value })}
      >
        {options[field].map((id) => (
          <option key={id} value={id}>
            {label(id, t)}
          </option>
        ))}
      </select>
    </label>
  )
}
function gridColumns(props: Props, small: boolean, medium: boolean) {
  const { t, locale, edit, change } = props
  const keys: (Stack | "title" | "date")[] = small
    ? ["title", "stage"]
    : medium
      ? ["title", "stage", "owner"]
      : ["title", "stage", "owner", "channel", "date"]
  return keys.map((key): TableColumn<Story> => ({
    id: key,
    label: t[key],
    sortable: true,
    value: (r) => rank(r, key, locale),
    render: (r) => {
      const title = headline(r, locale)
      if (key === "title")
        return (
          <div className="at-story">
            <button
              className="at-open"
              type="button"
              aria-label={t.open + " " + title}
              title={t.open + " " + title}
              onClick={(e) => edit(r, e.currentTarget)}
            >
              <Cover id={r.id} />
              <Expand size={14} />
            </button>
            <div>
              <InlineEdit
                label={title}
                value={title}
                validate={(value) => (check({ ...r, title: value }) ? t.badTitle : undefined)}
                onSave={(value) => change(r.id, { title: value })}
              />
              {medium && (
                <small>
                  <span>
                    {small && r.owner + " · "}
                    {t[r.channel]}
                  </span>{" "}
                  <time dateTime={r.date}>{dateLabel(r, locale)}</time>
                </small>
              )}
            </div>
          </div>
        )
      if (key === "date")
        return (
          <button
            type="button"
            className="at-date"
            aria-label={dateLabel(r, locale) + " · " + title}
            onClick={(e) => edit(r, e.currentTarget)}
          >
            <CalendarDays size={14} />
            {dateLabel(r, locale)}
          </button>
        )
      return <Picker row={r} field={key} props={props} />
    },
  }))
}
function Board(props: Props) {
  const { rows, view, t, locale, change, edit } = props
  const stack = view.group === "none" ? "stage" : view.group
  const groups = groupRows(rows, stack)
  const board = useRef<HTMLDivElement>(null)
  const counts = Object.fromEntries(
    groups.map((g, i) => ["--at-total-" + i, JSON.stringify(String(g.rows.length))]),
  )
  return (
    <div ref={board} style={counts as CSSProperties}>
      <div className="at-jump" role="navigation" aria-label={t.jump}>
        {groups.map((g, i) => (
          <button
            type="button"
            key={g.id}
            onClick={() => {
              const section = board.current!.querySelectorAll<HTMLElement>(".limo-kanban-column")[i]
              section.tabIndex = -1
              section.focus({ preventScroll: true })
              section.scrollIntoView?.({ block: "start" })
            }}
          >
            {label(g.id, t)} <b>{g.rows.length}</b>
          </button>
        ))}
      </div>
      <KanbanBoard
        className="at-board"
        columns={groups.map((g) => ({ id: g.id, title: label(g.id, t) }))}
        cards={rows.map((row) => ({
          id: row.id,
          columnId: row[stack],
          title: headline(row, locale),
          description: (
            <>
              <button
                type="button"
                className="at-picture"
                onClick={(e) => edit(row, e.currentTarget)}
                aria-label={t.open + " " + headline(row, locale)}
              >
                <Cover id={row.id} />
                <ArrowUpRight size={16} />
              </button>
              <span className="at-card-meta">
                <span data-tone={stack === "stage" ? row.channel : row.stage}>
                  {t[stack === "stage" ? row.channel : row.stage]}
                </span>
                {stack === "stage" ? row.owner : t[row.channel]}
              </span>
              <span className="at-card-meta">
                {stack !== "stage" && <strong>{row.owner}</strong>}
                {dateLabel(row, locale)}
              </span>
            </>
          ),
        }))}
        onMove={(id, value) => change(id, { [stack]: value })}
        moveLabel={(card) => t.move + " " + card.title}
      />
    </div>
  )
}
export function Stories(props: Props) {
  const { view, t, rows, set, select, selected } = props
  const box = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(1000)
  useLayoutEffect(() => {
    const el = box.current!
    const read = () => {
      if (el.clientWidth) resize(el.clientWidth)
    }
    read()
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const columns = gridColumns(props, width < 570, width < 820)
  return (
    <div
      className="at-content"
      ref={box}
      data-small={width < 570}
      onKeyDown={(event) => {
        const cell = event.target as HTMLElement
        if (event.key !== "Enter" || !cell.matches("td")) return
        event.preventDefault()
        const picker = cell.querySelector("select")
        if (picker) picker.focus()
        else cell.querySelector<HTMLButtonElement>(".limo-inline-edit button,.at-date")?.click()
      }}
    >
      {view.layout === "board" ? (
        <Board {...props} />
      ) : (
        groupRows(rows, view.group).map(
          (group) =>
            group.rows.length > 0 && (
              <section key={group.id} className="at-group">
                {group.id !== "none" && (
                  <h3>
                    <i data-tone={group.id} />
                    {label(group.id, t)}
                    <small>{t.count(group.rows.length)}</small>
                  </h3>
                )}
                <DataGrid
                  className="at-table"
                  label={group.id === "none" ? t.stories : label(group.id, t)}
                  rows={group.rows}
                  columns={columns}
                  sort={view.sort}
                  onSortChange={(sort) => set({ sort })}
                  selectedIds={selected}
                  onSelectionChange={select}
                />
              </section>
            ),
        )
      )}
    </div>
  )
}
