import { useLayoutEffect, useRef, useState } from "react"
import { DataGrid, type DataSort, type TableColumn } from "@limo-ui/react"
import { ArrowUpRight, Globe2, LockKeyhole, UsersRound } from "lucide-react"
import { fields, type Issue, type FieldName } from "./store"
import { type Copy } from "./copy"

type Props = {
  t: Copy
  rows: readonly Issue[]
  fields?: readonly FieldName[]
  selected?: string
  open?: (row: Issue, origin: HTMLElement) => void
  sort?: DataSort | null
  onSort?: (sort: DataSort) => void
}

function Value({ row, field, t }: { row: Issue; field: FieldName; t: Copy }) {
  if (field === "owner")
    return (
      <span className="gv-row gv-owner">
        <i data-person={row.owner}>{row.owner[0].toUpperCase()}</i>
        {row.owner}
      </span>
    )
  if (field === "scope") {
    const Icon = row.scope === "public" ? Globe2 : row.scope === "team" ? UsersRound : LockKeyhole
    return (
      <span className="gv-row gv-scope">
        <Icon size={14} />
        {t[row.scope]}
      </span>
    )
  }
  if (field === "status")
    return (
      <span className="gv-status" data-status={row.status}>
        {t[row.status]}
      </span>
    )
  return <span>{row[field]}</span>
}

export function Rows({ rows, t, open, fields: projection = fields, selected, sort, onSort }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(960)
  useLayoutEffect(() => {
    const root = box.current!
    const update = () => {
      if (root.clientWidth) resize(root.clientWidth)
    }
    update()
    if (!window.ResizeObserver) return
    const observe = new ResizeObserver(update)
    observe.observe(root)
    return () => observe.disconnect()
  }, [])
  const small = !!open && width < 690
  const shown = small ? fields.slice(0, 3) : projection
  const columns: TableColumn<Issue>[] = shown.map((field) => ({
    id: field,
    label: field,
    sortable: !!onSort,
    value: (row) => (field === "id" ? Number(row.id) : row[field]),
    render: (row) => {
      if (!open) return <code>{row[field]}</code>
      if (field === "id")
        return (
          <button
            type="button"
            className="gv-id"
            aria-label={t.row + " " + row.id}
            aria-current={selected === row.id || undefined}
            data-id={row.id}
            onClick={(e) => open(row, e.currentTarget)}
          >
            {row.id}
            <ArrowUpRight size={13} />
          </button>
        )
      if (field === "title")
        return (
          <div className="gv-title">
            {row.title}
            {small && (
              <small>
                {row.owner} · {t[row.scope]} · {row.points} pt
              </small>
            )}
          </div>
        )
      return <Value row={row} field={field} t={t} />
    },
  }))
  function activate(origin: HTMLElement) {
    const cell = origin.closest("td")
    const id = cell?.closest("tr")?.querySelector<HTMLButtonElement>(".gv-id")?.dataset.id
    const row = rows.find((r) => r.id === id)
    if (row && cell) open?.(row, cell)
  }
  return (
    <div
      ref={box}
      className="gv-grid"
      data-compact={small}
      data-edit={!!open}
      onClick={(event) => {
        const el = event.target as HTMLElement
        if (!el.closest("button")) activate(el)
      }}
      onKeyDown={(event) => {
        const el = event.target as HTMLElement
        if (open && el.matches("td") && ["Enter", " "].includes(event.key)) {
          event.preventDefault()
          activate(el)
        }
      }}
    >
      <DataGrid
        className="gv-frame"
        label={open ? t.grid : t.results}
        rows={rows}
        columns={columns}
        sort={sort}
        onSortChange={onSort}
        selectable={false}
        resizable={false}
      />
    </div>
  )
}
