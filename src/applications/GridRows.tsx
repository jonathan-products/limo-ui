"use client"

import { ChevronRight, ListFilter, FunnelX, X } from "lucide-react"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
  type RefObject,
  type FocusEvent,
} from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Popover } from "../overlays/anchored.js"
import type { TableColumn, TableRow } from "./data.js"

const en = {
  select: "Select visible rows",
  filter: "Filter ",
  clear: "Clear filter",
  apply: "Apply",
  expand: "Expand ",
  collapse: "Collapse ",
}
const labels = {
  en,
  "zh-CN": {
    select: "选择可见行",
    filter: "筛选",
    clear: "清除筛选",
    apply: "应用",
    expand: "展开",
    collapse: "折叠",
  },
} satisfies Record<LimoLocale, typeof en>

export type Filters = Readonly<Record<string, string>>
export interface GridOptions<Row extends TableRow> {
  /** Child IDs must be unique across all levels. */
  getChildren?: (row: Row) => readonly Row[] | undefined
  expandedIds?: readonly string[]
  defaultExpandedIds?: readonly string[]
  onExpandedChange?: (ids: string[]) => void
  /** Case-insensitive substring matches, combined with AND. */
  filters?: Filters
  defaultFilters?: Filters
  onFiltersChange?: (filters: Filters) => void
}
interface VisibleRow<Row> {
  item: Row
  level: number
  parent?: string
  expanded?: boolean
}

function project<Row extends TableRow>(
  rows: readonly Row[],
  options: GridOptions<Row>,
  expanded: Set<string>,
  order: (rows: readonly Row[]) => readonly Row[],
  matches?: (item: Row) => boolean,
) {
  function visit(items: readonly Row[], ancestors: readonly string[]): VisibleRow<Row>[] {
    return order(items).flatMap((item) => {
      if (ancestors.includes(item.id)) return []
      const children = options.getChildren?.(item) ?? []
      const open = expanded.has(item.id)
      const below = children.length && (open || matches) ? visit(children, [...ancestors, item.id]) : []
      if (matches && !matches(item) && !below.length) return []
      const branch: VisibleRow<Row> = {
        item,
        level: ancestors.length + 1,
        parent: ancestors[ancestors.length - 1],
        expanded: matches ? (below.length ? true : undefined) : children.length ? open : undefined,
      }
      return [branch, ...below]
    })
  }
  return visit(rows, [])
}

export function useGridRows<Row extends TableRow>(
  rows: readonly Row[],
  columns: readonly TableColumn<Row>[],
  options: GridOptions<Row>,
  order: (rows: readonly Row[]) => readonly Row[],
) {
  const [local, setLocal] = useState<Filters>(options.defaultFilters ?? {})
  const [open, setOpen] = useState(options.defaultExpandedIds ?? [])
  const filters = options.filters ?? local
  const expanded = useMemo(() => new Set(options.expandedIds ?? open), [options.expandedIds, open])
  const { visible, filtering } = useMemo(() => {
    const terms = columns.flatMap(({ filterable, id, value }) => {
      const term =
        filterable &&
        Object.prototype.hasOwnProperty.call(filters, id) &&
        filters[id]?.trim().toLocaleLowerCase()
      return term
        ? [
            (row: Row) =>
              String(value(row) ?? "")
                .toLocaleLowerCase()
                .includes(term),
          ]
        : []
    })
    const matches = terms.length ? (row: Row) => terms.every((test) => test(row)) : undefined
    return {
      visible: project(rows, { getChildren: options.getChildren }, expanded, order, matches),
      filtering: Boolean(matches),
    }
  }, [rows, columns, filters, options.getChildren, expanded, order])
  function apply(id: string, text: string) {
    const rest = Object.fromEntries(Object.entries(filters).filter(([key]) => key !== id))
    const next = text ? { ...rest, [id]: text } : rest
    if (options.filters === undefined) setLocal(next)
    options.onFiltersChange?.(next)
  }
  function toggle(id: string) {
    const next = expanded.has(id) ? [...expanded].filter((key) => key !== id) : [...expanded, id]
    if (options.expandedIds === undefined) setOpen(next)
    options.onExpandedChange?.(next)
  }
  return { visible, filters, apply, toggle, filtering }
}

export function GridFilter({
  label,
  value,
  apply,
}: {
  label: string
  value: string
  apply: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const input = useRef<HTMLInputElement>(null)
  const { locale } = useLimoLocale()
  const copy = labels[locale]
  const title = copy.filter + label
  function commit(text: string) {
    apply(text.trim())
    setOpen(false)
  }
  const origin = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Popover
        title={title}
        open={open}
        initialFocus={input}
        onOpenChange={(next) => {
          if (next) setDraft(value)
          setOpen(next)
        }}
        trigger={
          <button
            ref={origin}
            type="button"
            className="limo-grid-filter"
            aria-label={title}
            title={value ? title + " · " + value : title}
            aria-pressed={Boolean(value)}
          >
            <ListFilter size={16} aria-hidden />
          </button>
        }
      >
        <Input
          ref={input}
          aria-label={label}
          value={draft}
          onValueChange={setDraft}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
              event.preventDefault()
              commit(draft)
            }
          }}
        />
        <div className="limo-grid-filter-actions">
          <Button variant="ghost" size="sm" disabled={!value} onClick={() => commit("")}>
            <FunnelX size={14} aria-hidden />
            {copy.clear}
          </Button>
          <Button size="sm" onClick={() => commit(draft)}>
            {copy.apply}
          </Button>
        </div>
      </Popover>
      {value && (
        <button
          type="button"
          className="limo-grid-query"
          aria-label={copy.clear + " " + label + " · " + value}
          onClick={() => {
            origin.current?.focus()
            commit("")
          }}
        >
          <span>{value}</span>
          <X size={14} aria-hidden />
        </button>
      )}
    </>
  )
}

export function GridBranch({
  level,
  label,
  expanded,
  toggle,
  children,
}: {
  level: number
  label: string
  expanded?: boolean
  toggle?: () => void
  children: ReactNode
}) {
  const { locale } = useLimoLocale()
  const copy = labels[locale]
  return (
    <div
      className={level ? "limo-grid-branch" : "limo-grid-flat"}
      style={
        level > 1 ? { paddingInlineStart: "calc(" + (level - 1) + " * var(--limo-space-4))" } : undefined
      }
    >
      {!level ? null : expanded === undefined || !toggle ? (
        <span aria-hidden />
      ) : (
        <button
          type="button"
          tabIndex={-1}
          aria-label={(expanded ? copy.collapse : copy.expand) + label}
          aria-expanded={expanded}
          onClick={toggle}
        >
          <ChevronRight aria-hidden size={16} />
        </button>
      )}
      <div>{children}</div>
    </div>
  )
}

export function GridChecks({
  ids,
  selected,
  select,
}: {
  ids: readonly string[]
  selected: ReadonlySet<string>
  select: (ids: string[]) => void
}) {
  const { locale } = useLimoLocale()
  const shown = useMemo(() => new Set(ids), [ids])
  const count = useMemo(() => ids.filter((id) => selected.has(id)).length, [ids, selected])
  const all = count > 0 && count === ids.length
  return (
    <label>
      <input
        type="checkbox"
        checked={all}
        disabled={!ids.length}
        aria-label={labels[locale].select}
        ref={(node) => {
          if (node) node.indeterminate = count > 0 && !all
        }}
        onChange={(event) => {
          // Browsers clear this flag before a controlled host can veto the change.
          event.currentTarget.indeterminate = count > 0 && !all
          select(all ? [...selected].filter((id) => !shown.has(id)) : [...new Set([...selected, ...ids])])
        }}
      />
    </label>
  )
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

// A host may collapse or filter a row while a descendant still has focus.
export function useGridRecovery<Row extends TableRow>(
  table: RefObject<HTMLTableElement | null>,
  visible: VisibleRow<Row>[],
  selectable: boolean,
) {
  const anchor = useRef<{ node: Element; ids: string[]; cell: number } | null>(null)
  function onFocusCapture(event: FocusEvent<HTMLTableSectionElement>) {
    const node = event.target
    const cell = node.closest("td")
    const index =
      cell?.parentElement instanceof HTMLTableRowElement ? cell.parentElement.sectionRowIndex : -1
    if (!cell || !visible[index] || cell.closest("table") !== table.current) return
    const ids = [visible[index].item.id]
    let level = visible[index].level
    for (let i = index - 1; i >= 0 && level > 1; i--) {
      if (visible[i].level < level) {
        level = visible[i].level
        ids.push(visible[i].item.id)
      }
    }
    anchor.current = { node, ids, cell: cell.cellIndex }
  }
  function onBlurCapture(event: FocusEvent<HTMLTableSectionElement>) {
    const from = event.target
    if (event.relatedTarget) anchor.current = null
    else
      queueMicrotask(() => {
        if (anchor.current?.node === from && from.ownerDocument.activeElement !== from)
          anchor.current = null
      })
  }
  useLayout(() => {
    const old = anchor.current
    const grid = table.current
    if (!old || !grid || old.node.isConnected) return
    anchor.current = null
    const doc = grid.ownerDocument
    if (doc.activeElement !== doc.body) return
    const id = old.ids.find((id) => visible.some(({ item }) => item.id === id))
    const row =
      grid.tBodies[0]?.rows[
        Math.max(
          0,
          visible.findIndex(({ item }) => item.id === id),
        )
      ]
    const cell = row?.cells[old.cell] ?? row?.cells[Number(selectable)]
    if (!visible.length || !cell) grid.focus()
    else if (selectable && !old.cell) cell.querySelector("input")?.focus()
    else cell.focus()
  })
  return { onFocusCapture, onBlurCapture }
}
