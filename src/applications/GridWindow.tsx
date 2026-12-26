"use client"

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type RefObject,
} from "react"
import type { TableRow } from "./data.js"

export interface GridWindowOptions {
  /** Total scroll viewport height in px, including the sticky header. */
  height: number
  /** Fixed height in px. Allow enough room for the tallest cell. Minimum 44. */
  rowHeight: number
  /** Extra rows rendered above and below the viewport. Default 3. */
  overscan?: number
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect
function pixels(value: number | undefined, fallback: number, min: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(min, Math.round(value)) : fallback
}

interface Address {
  id: string
  index: number
  column: number
}

function focusCell(grid: HTMLTableElement, index: number, column: number) {
  const target = grid.tBodies[0]?.querySelector<HTMLTableRowElement>('tr[data-grid-index="' + index + '"]')
  const cell = target?.cells[column] ?? target?.cells[0]
  if (!cell) return false
  const control = cell.classList.contains("limo-grid-check") ? cell.querySelector("input") : cell
  control?.focus({ preventScroll: true })
  return true
}

// scrollIntoView alone can put a cell underneath the sticky start column.
function revealColumn(cell: HTMLTableCellElement, host: HTMLElement) {
  if (cell.matches("[data-frozen]")) return
  const box = host.getBoundingClientRect()
  const rtl = getComputedStyle(host).direction === "rtl"
  const edge = cell
    .parentElement!.querySelector<HTMLTableCellElement>('[data-frozen="start"]')
    ?.getBoundingClientRect()
  const left = box.left + host.clientLeft
  const a = !rtl && edge ? edge.right : left
  const b = rtl && edge ? edge.left : left + host.clientWidth
  const rect = cell.getBoundingClientRect()
  if (rect.left < a) host.scrollLeft += rect.left - a
  else if (rect.right > b) host.scrollLeft += rect.right - b
}

// Preserve a manual pan. Pick a visible cell in the same row rather than
// scrolling back to the column the user just moved away from.
function pannedDestination(grid: HTMLTableElement, host: HTMLElement) {
  const active = host.ownerDocument.activeElement
  const cell = active?.closest("td")
  if (!active || !cell || cell.closest("table") !== grid || cell.hasAttribute("data-frozen")) return
  const row = cell.parentElement as HTMLTableRowElement
  const pinned = row.querySelector<HTMLTableCellElement>(':scope > td[data-frozen="start"]')
  const box = host.getBoundingClientRect()
  const left = box.left + host.clientLeft
  const right = left + host.clientWidth
  const rect = active.getBoundingClientRect()
  if (pinned) {
    const edge = pinned.getBoundingClientRect()
    const rtl = getComputedStyle(host).direction === "rtl"
    if (rect.left < (rtl ? left : edge.right) - 1 || rect.right > (rtl ? edge.left : right) + 1)
      return pinned
    return
  }
  if (rect.left < right && rect.right > left) return
  let best: HTMLTableCellElement | undefined
  let extent = 0
  for (const candidate of row.cells) {
    if (!candidate.hasAttribute("tabindex")) continue
    const bounds = candidate.getBoundingClientRect()
    if (bounds.left >= left - 1 && bounds.right <= right + 1) return candidate
    const overlap = Math.min(right, bounds.right) - Math.max(left, bounds.left)
    if (overlap > extent) {
      best = candidate
      extent = overlap
    }
  }
  return best
}

export function useGridWindow(
  table: RefObject<HTMLTableElement | null>,
  rows: readonly TableRow[],
  config: GridWindowOptions | undefined,
  freeze: boolean,
  selectable: boolean,
  selected: ReadonlySet<string>,
) {
  const rowHeight = pixels(config?.rowHeight, 48, 44)
  const height = pixels(config?.height, 320, rowHeight + 64)
  const extra = pixels(config?.overscan, 3, 0)
  const [top, setTop] = useState(0)
  const [measured, setMeasured] = useState(0)
  const [pin, setPin] = useState(false)
  const [origin, setOrigin] = useState(0)
  const [width, setWidth] = useState(0)
  const anchor = useRef<Address | null>(null)
  const last = useRef<string | undefined>(undefined)
  const pending = useRef<Address | null>(null)
  const panning = useRef(false)
  const indices = useMemo(() => new Map(config ? rows.map(({ id }, i) => [id, i]) : []), [rows, !!config])
  const previous = useRef(indices)
  const viewport = Math.max(rowHeight, measured || height - 48)
  const max = Math.max(0, rowHeight * rows.length - viewport)
  const offset = Math.min(max, Math.max(0, top))
  const first = Math.floor(offset / rowHeight)
  const start = config ? Math.max(0, first - extra) : 0
  const end = config
    ? Math.min(rows.length, Math.ceil((offset + viewport) / rowHeight) + extra)
    : rows.length

  useLayout(() => {
    const grid = table.current
    const host = grid?.parentElement
    if ((!config && !freeze) || !grid || !host) return
    function measure() {
      const cells = Array.from(grid!.tHead!.rows[0].cells)
      const check = selectable ? (cells[0]?.offsetWidth ?? 0) : 0
      const label = cells[Number(selectable)]?.offsetWidth ?? 0
      const other = Math.max(0, ...cells.slice(Number(selectable) + 1).map((cell) => cell.offsetWidth))
      // Release the pin before a complete neighboring column would be obscured.
      setPin(freeze && other > 0 && host!.clientWidth >= check + label + other)
      setOrigin(check)
      setWidth(host!.clientWidth)
      setMeasured(host!.clientHeight - grid!.tHead!.offsetHeight)
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    observer.observe(grid.tHead!)
    for (const cell of grid.tHead!.rows[0].cells) observer.observe(cell)
    return () => observer.disconnect()
  }, [!!config, freeze, selectable, table, rows.length === 0, height])

  useLayout(() => {
    const grid = table.current
    const cell = grid?.ownerDocument.activeElement?.closest("td,th") as HTMLTableCellElement | null
    if (grid && cell && cell.closest("table") === grid) revealColumn(cell, grid.parentElement!)
  }, [table, width, pin, origin, freeze])

  function jump(index: number, column: number, focus = true) {
    const grid = table.current
    const host = grid?.parentElement
    if (!grid || !host || !rows[index]) return
    const target = index * rowHeight
    const y = Math.max(0, Math.min(max, Math.min(target, Math.max(offset, target + rowHeight - viewport))))
    host.scrollTop = y
    setTop(y)
    if (!focus) return
    if (!focusCell(grid, index, column)) {
      pending.current = { id: rows[index].id, index, column }
    }
  }

  function onScroll() {
    const grid = table.current
    const host = grid?.parentElement
    if (!grid || !host) return
    const y = Math.min(max, Math.max(0, host.scrollTop))
    const destination = pannedDestination(grid, host)
    if (destination) {
      panning.current = true
      try {
        destination.focus({ preventScroll: true })
      } finally {
        panning.current = false
      }
    }
    if (!config || y === offset) return
    const current = anchor.current
    if (current && !pending.current) {
      const upper = Math.ceil(y / rowHeight)
      const lower = Math.max(upper, Math.floor((y + viewport) / rowHeight) - 1)
      const index = Math.max(upper, Math.min(current.index, lower))
      if (index !== current.index && rows[index]) {
        pending.current = { id: rows[index].id, index, column: current.column }
      }
    }
    setTop(y)
  }

  useLayout(() => {
    const grid = table.current
    if (!config || !grid) return
    const old = previous.current
    previous.current = indices
    const command = pending.current
    if (command) {
      pending.current = null
      if (focusCell(grid, command.index, command.column)) return
    }
    const current = anchor.current
    if (current) {
      const index = indices.get(current.id) ?? Math.min(current.index, rows.length - 1)
      if (index < 0) {
        anchor.current = null
        grid.focus()
      } else if (
        index !== current.index ||
        rows[index].id !== current.id ||
        !grid.contains(grid.ownerDocument.activeElement)
      ) {
        jump(index, current.column)
        anchor.current = { ...current, index, id: rows[index].id }
      }
    } else if (old !== indices) {
      const id =
        last.current !== undefined && selected.has(last.current)
          ? last.current
          : (selected.values().next().value ?? last.current)
      const index = id === undefined ? undefined : indices.get(id)
      if (id !== undefined && index !== undefined && old.get(id) !== index) jump(index, 0, false)
      else if (top > max) setTop(max)
    }
  })

  function onFocusCapture(event: FocusEvent<HTMLTableElement>) {
    const grid = table.current!
    const cell = event.target.closest("td,th") as HTMLTableCellElement | null
    if (!cell || cell.closest("table") !== grid) return
    if (!panning.current) revealColumn(cell, grid.parentElement!)
    const index = Number(cell.parentElement?.dataset.gridIndex)
    if (!rows[index]) return
    const id = rows[index].id
    last.current = id
    anchor.current = { id, index, column: cell.cellIndex }
  }
  function onBlurCapture(event: FocusEvent<HTMLTableElement>) {
    if (event.relatedTarget) {
      anchor.current = null
      return
    }
    const node = event.target
    queueMicrotask(() => {
      if (node.isConnected && node.ownerDocument.activeElement === node.ownerDocument.body)
        anchor.current = null
    })
  }
  return {
    start,
    end,
    first,
    rowHeight,
    height,
    origin,
    pin: freeze && pin,
    pageSize: Math.max(1, Math.floor(viewport / rowHeight)),
    jump,
    onScroll,
    onFocusCapture,
    onBlurCapture,
  }
}

export function GridSpace({ height, span }: { height: number; span: number }) {
  return height > 0 ? (
    <tr role="presentation" aria-hidden="true" className="limo-grid-space">
      <td colSpan={span} style={{ height }} />
    </tr>
  ) : null
}
