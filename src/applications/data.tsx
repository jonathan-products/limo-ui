"use client"

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Button } from "../controls/actions.js"

export * from "./data-views.js"

type DataLabels = {
  noRows: string
  noItems: string
  select: string
  selectRow: (name: string | number) => string
  widthFor: (name: string) => string
}
const dataLabels = {
  en: {
    noRows: "No rows",
    noItems: "No items",
    select: "Select",
    selectRow: (name) => "Select " + name,
    widthFor: (name) => "Width for " + name,
  },
  "zh-CN": {
    noRows: "暂无数据",
    noItems: "暂无项目",
    select: "选择",
    selectRow: (name) => "选择 " + name,
    widthFor: (name) => name + " 列宽",
  },
} satisfies Record<LimoLocale, DataLabels>

export interface TableRow {
  id: string
}

export interface TableColumn<Row extends TableRow> {
  id: string
  label: string
  value: (row: Row) => string | number | null
  render?: (row: Row) => ReactNode
  sortable?: boolean
  width?: number
}

export interface TableProps<Row extends TableRow> {
  label: string
  rows: readonly Row[]
  columns: readonly TableColumn<Row>[]
  emptyMessage?: ReactNode
  className?: string
}

function cellContent<Row extends TableRow>(column: TableColumn<Row>, row: Row) {
  return column.render ? column.render(row) : column.value(row)
}

export function Table<Row extends TableRow>({
  label,
  rows,
  columns,
  emptyMessage,
  className,
}: TableProps<Row>) {
  const { locale } = useLimoLocale()
  const copy = dataLabels[locale]
  const table = (
    <div className={clsx("limo-data-scroll", className)}>
      <table className="limo-data-table" aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.id} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.id}>{cellContent(column, row)}</td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={Math.max(1, columns.length)}>
                {emptyMessage === undefined ? copy.noRows : emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{table}</AdaptiveHeight>
}

export interface DataSort {
  column: string
  direction: "ascending" | "descending"
}

export interface DataGridProps<Row extends TableRow> extends TableProps<Row> {
  sort?: DataSort | null
  defaultSort?: DataSort
  onSortChange?: (sort: DataSort) => void
  selectedIds?: readonly string[]
  defaultSelectedIds?: readonly string[]
  onSelectionChange?: (ids: string[]) => void
  selectable?: boolean
  resizable?: boolean
  onColumnResize?: (id: string, width: number) => void
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })

function sortedRows<Row extends TableRow>(
  rows: readonly Row[],
  columns: readonly TableColumn<Row>[],
  sort?: DataSort | null,
) {
  const column = columns.find((item) => item.sortable && item.id === sort?.column)
  if (!column || !sort) return rows
  return [...rows].sort((a, b) => {
    const left = column.value(a)
    const right = column.value(b)
    const result =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : collator.compare(String(left ?? ""), String(right ?? ""))
    return sort.direction === "ascending" ? result : -result
  })
}

function clampWidth(width: number) {
  return Number.isFinite(width) ? Math.max(80, Math.min(480, width)) : 160
}

interface GridHeaderProps<Row extends TableRow> {
  column: TableColumn<Row>
  sort?: DataSort | null
  onSort: (id: string) => void
  width?: number
  onResize: (width: number) => void
}

function GridHeader<Row extends TableRow>({ column, sort, onSort, width, onResize }: GridHeaderProps<Row>) {
  const { locale } = useLimoLocale()
  const direction = sort?.column === column.id ? sort.direction : undefined
  const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowUpDown
  return (
    <th scope="col" role="columnheader" aria-sort={direction}>
      {column.sortable ? (
        <Button size="sm" variant="ghost" onClick={() => onSort(column.id)}>
          {column.label}
          <Icon size={14} aria-hidden="true" />
        </Button>
      ) : (
        column.label
      )}
      {width !== undefined && (
        <input
          className="limo-grid-width"
          type="range"
          min={80}
          max={480}
          step={8}
          value={width}
          aria-label={dataLabels[locale].widthFor(column.label)}
          onChange={(event) => onResize(event.currentTarget.valueAsNumber)}
        />
      )}
    </th>
  )
}

interface CellPosition {
  rowId: string
  columnId: string
}

function gridDestination(
  key: string,
  row: number,
  column: number,
  rowCount: number,
  columnCount: number,
  rtl: boolean,
) {
  switch (key) {
    case "ArrowDown":
      return [Math.min(row + 1, rowCount - 1), column]
    case "ArrowUp":
      return [Math.max(row - 1, 0), column]
    case "ArrowRight":
      return [row, Math.max(0, Math.min(column + (rtl ? -1 : 1), columnCount - 1))]
    case "ArrowLeft":
      return [row, Math.max(0, Math.min(column + (rtl ? 1 : -1), columnCount - 1))]
    case "Home":
      return [row, 0]
    case "End":
      return [row, columnCount - 1]
    default:
      return undefined
  }
}

export function DataGrid<Row extends TableRow>({
  label,
  rows,
  columns,
  sort,
  defaultSort,
  onSortChange,
  selectedIds,
  defaultSelectedIds = [],
  onSelectionChange,
  selectable = selectedIds !== undefined ||
    defaultSelectedIds.length > 0 ||
    onSelectionChange !== undefined,
  resizable,
  onColumnResize,
  emptyMessage,
  className,
}: DataGridProps<Row>) {
  const { locale } = useLimoLocale()
  const copy = dataLabels[locale]
  const [localSort, setLocalSort] = useState(defaultSort)
  const [localSelected, setLocalSelected] = useState(defaultSelectedIds)
  const [widths, setWidths] = useState<Readonly<Record<string, number>>>({})
  const [focus, setFocus] = useState<CellPosition>()
  const tableRef = useRef<HTMLTableElement>(null)
  const currentSort = sort === undefined ? localSort : sort
  const ordered = sortedRows(rows, columns, currentSort)
  const selected = new Set(selectedIds ?? localSelected)
  const activeRow = ordered.find((row) => row.id === focus?.rowId) ?? ordered[0]
  const activeColumn = columns.find((column) => column.id === focus?.columnId) ?? columns[0]

  function changeSort(id: string) {
    const direction =
      currentSort?.column === id && currentSort.direction === "ascending" ? "descending" : "ascending"
    const next = { column: id, direction } as const
    if (sort === undefined) setLocalSort(next)
    onSortChange?.(next)
  }

  function toggle(id: string) {
    const next = selected.has(id) ? [...selected].filter((value) => value !== id) : [...selected, id]
    if (selectedIds === undefined) setLocalSelected(next)
    onSelectionChange?.(next)
  }

  function move(event: KeyboardEvent<HTMLTableCellElement>, rowIndex: number, columnIndex: number) {
    if (event.target !== event.currentTarget) return
    if (event.key === " " && selectable) {
      event.preventDefault()
      toggle(ordered[rowIndex].id)
      return
    }
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const destination = gridDestination(
      event.key,
      rowIndex,
      columnIndex,
      ordered.length,
      columns.length,
      rtl,
    )
    if (!destination) return
    event.preventDefault()
    tableRef.current?.tBodies
      .item(0)
      ?.rows.item(destination[0])
      ?.cells.item(destination[1] + Number(selectable))
      ?.focus()
  }

  const table = (
    <div className={clsx("limo-data-scroll", className)}>
      <table
        ref={tableRef}
        className="limo-data-table limo-data-grid"
        role="grid"
        aria-label={label}
        aria-multiselectable={selectable || undefined}
      >
        {resizable && (
          <colgroup>
            {selectable && <col />}
            {columns.map((column) => (
              <col
                key={column.id}
                style={{ width: clampWidth(widths[column.id] ?? column.width ?? 160) }}
              />
            ))}
          </colgroup>
        )}
        <thead>
          <tr role="row">
            {selectable && (
              <th scope="col" role="columnheader">
                {copy.select}
              </th>
            )}
            {columns.map((column) => (
              <GridHeader
                key={column.id}
                column={column}
                sort={currentSort}
                onSort={changeSort}
                width={resizable ? clampWidth(widths[column.id] ?? column.width ?? 160) : undefined}
                onResize={(width) => {
                  setWidths((previous) => ({ ...previous, [column.id]: width }))
                  onColumnResize?.(column.id, width)
                }}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {ordered.map((row, rowIndex) => (
            <tr key={row.id} role="row" aria-selected={selectable ? selected.has(row.id) : undefined}>
              {selectable && (
                <td role="gridcell">
                  <input
                    type="checkbox"
                    aria-label={copy.selectRow(columns[0]?.value(row) ?? row.id)}
                    checked={selected.has(row.id)}
                    onChange={() => toggle(row.id)}
                  />
                </td>
              )}
              {columns.map((column, columnIndex) => (
                <td
                  key={column.id}
                  role="gridcell"
                  tabIndex={row.id === activeRow?.id && column.id === activeColumn?.id ? 0 : -1}
                  onFocus={() => setFocus({ rowId: row.id, columnId: column.id })}
                  onKeyDown={(event) => move(event, rowIndex, columnIndex)}
                >
                  {cellContent(column, row)}
                </td>
              ))}
            </tr>
          ))}
          {!ordered.length && (
            <tr role="row">
              <td role="gridcell" colSpan={Math.max(1, columns.length + Number(selectable))}>
                {emptyMessage === undefined ? copy.noRows : emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{table}</AdaptiveHeight>
}

export interface VirtualListProps<Item> {
  label: string
  items: readonly Item[]
  renderItem: (item: Item, index: number) => ReactNode
  getKey?: (item: Item, index: number) => string | number
  /** All rows must have this fixed height. */
  itemHeight: number
  height: number
  overscan?: number
  emptyMessage?: ReactNode
  className?: string
}

function positiveSize(size: number, fallback: number) {
  return Number.isFinite(size) && size > 0 ? size : fallback
}

export function VirtualList<Item>({
  label,
  items,
  renderItem,
  getKey,
  itemHeight,
  height,
  overscan = 3,
  emptyMessage,
  className,
}: VirtualListProps<Item>) {
  const { locale } = useLimoLocale()
  const copy = dataLabels[locale]
  const [scroll, setScroll] = useState(0)
  const rowSize = positiveSize(itemHeight, 32)
  const viewport = positiveSize(height, 240)
  const extra = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 3
  const offset = Math.min(scroll, Math.max(0, items.length * rowSize - viewport))
  const first = Math.max(0, Math.floor(offset / rowSize) - extra)
  const last = Math.min(items.length, Math.ceil((offset + viewport) / rowSize) + extra)
  return (
    <div
      className={clsx("limo-virtual-list", className)}
      style={{ blockSize: viewport }}
      role="list"
      aria-label={label}
      tabIndex={0}
      onScroll={(event) => setScroll(event.currentTarget.scrollTop)}
    >
      {items.length ? (
        <div
          className="limo-virtual-spacer"
          role="presentation"
          style={{ blockSize: items.length * rowSize }}
        >
          {items.slice(first, last).map((item, offset) => {
            const index = first + offset
            return (
              <div
                className="limo-virtual-row"
                role="listitem"
                aria-setsize={items.length}
                aria-posinset={index + 1}
                key={getKey?.(item, index) ?? index}
                style={{ blockSize: rowSize, insetBlockStart: rowSize * index }}
              >
                {renderItem(item, index)}
              </div>
            )
          })}
        </div>
      ) : (
        <div role="listitem">{emptyMessage === undefined ? copy.noItems : emptyMessage}</div>
      )}
    </div>
  )
}

export interface DescriptionListItem {
  id: string
  term: ReactNode
  description: ReactNode
}

export interface DescriptionListProps {
  items: readonly DescriptionListItem[]
  className?: string
}

export function DescriptionList({ items, className }: DescriptionListProps) {
  const list = (
    <dl className={clsx("limo-description-list", className)}>
      {items.map((item) => (
        <div key={item.id}>
          <dt>{item.term}</dt>
          <dd>{item.description}</dd>
        </div>
      ))}
    </dl>
  )
  return <AdaptiveHeight>{list}</AdaptiveHeight>
}
