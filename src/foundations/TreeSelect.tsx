"use client"

import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ChevronDown } from "lucide-react"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Popover } from "../overlays/anchored.js"
import { TreeView, type TreeViewItem } from "../patterns/TreeView.js"
import { useFormReset } from "./form-reset.js"

export interface TreeSelectMessages {
  placeholder: string
  searchLabel: string
  noItems: string
  noResults: string
}

export interface TreeSelectProps {
  label: string
  items: readonly TreeViewItem[]
  /** Selected node ID. Pass null for a controlled empty selection. */
  value?: string | null
  defaultValue?: string
  onValueChange?: (id: string) => void
  /** When present, the containing form receives the selected node ID. */
  name?: string
  disabled?: boolean
  messages?: Partial<TreeSelectMessages>
  className?: string
}

const defaultMessages = {
  en: {
    placeholder: "Choose an item",
    searchLabel: "Search items",
    noItems: "No items to choose",
    noResults: "No matching items",
  },
  "zh-CN": {
    placeholder: "选择项目",
    searchLabel: "搜索项目",
    noItems: "暂无可选项目",
    noResults: "没有匹配的项目",
  },
} satisfies Record<LimoLocale, TreeSelectMessages>

interface IndexedItem {
  label: string
  parentId?: string
}

function indexTree(items: readonly TreeViewItem[]) {
  const byId = new Map<string, IndexedItem>()

  function visit(branch: readonly TreeViewItem[], parentId?: string): TreeViewItem[] {
    const normalized: TreeViewItem[] = []
    for (const item of branch) {
      if (!item.id || !item.label || byId.has(item.id)) continue
      byId.set(item.id, { label: item.label, parentId })
      normalized.push({ ...item, children: item.children && visit(item.children, item.id) })
    }
    return normalized
  }

  return { items: visit(items), byId }
}

function ancestorIds(byId: ReadonlyMap<string, IndexedItem>, selected: IndexedItem | undefined) {
  const ids: string[] = []
  for (let parent = selected?.parentId; parent !== undefined; parent = byId.get(parent)?.parentId) {
    ids.push(parent)
  }
  return ids.reverse()
}

function filterTree(items: readonly TreeViewItem[], query: string) {
  const expandedIds: string[] = []

  function visit(branch: readonly TreeViewItem[]): TreeViewItem[] {
    const matches: TreeViewItem[] = []
    for (const item of branch) {
      const children = item.children ? visit(item.children) : []
      if (!children.length && !item.label.toLocaleLowerCase().includes(query)) continue
      if (children.length) expandedIds.push(item.id)
      matches.push({ ...item, children })
    }
    return matches
  }

  return { items: visit(items), expandedIds }
}

function revealSelected(options: HTMLDivElement | null) {
  const row = options?.querySelector<HTMLElement>(
    '.limo-tree-row[data-selected]:not([aria-hidden="true"] *)',
  )
  if (!options || !row) return

  // Measure relative to the scrollport, without depending on TreeView's offset parent.
  const viewport = options.getBoundingClientRect()
  const bounds = row.getBoundingClientRect()
  const scale = viewport.height / options.offsetHeight
  if (!scale || !bounds.height) return
  const start = (bounds.top - viewport.top) / scale + options.scrollTop - options.clientTop
  const end = start + Math.min(bounds.height / scale, options.clientHeight)
  if (start < options.scrollTop) options.scrollTop = Math.max(0, Math.floor(start))
  else if (end > options.scrollTop + options.clientHeight)
    options.scrollTop = Math.ceil(end - options.clientHeight)
}

export function TreeSelect({
  label,
  items,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  messages,
  className,
}: TreeSelectProps) {
  const { locale } = useLimoLocale()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [localValue, setLocalValue] = useState(defaultValue ?? null)
  const [open, setOpen] = useState(false)
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr")
  const [query, setQuery] = useState("")
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const [searchExpansion, setSearchExpansion] = useState<string[]>()
  const model = useMemo(() => indexTree(items), [items])
  const selectedId = value === undefined ? localValue : value
  const selected = selectedId === null ? undefined : model.byId.get(selectedId)
  const searchTerm = query.trim().toLocaleLowerCase()
  const filtered = useMemo(
    () => (searchTerm ? filterTree(model.items, searchTerm) : undefined),
    [model, searchTerm],
  )
  const shown = filtered?.items ?? model.items
  const words = { ...defaultMessages[locale], ...messages }

  const reset = useCallback(() => setLocalValue(defaultValue ?? null), [defaultValue])
  useFormReset(trigger, undefined, value === undefined ? reset : undefined)

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  function changeOpen(next: boolean) {
    if (next) {
      const target = trigger.current
      setDirection(target && getComputedStyle(target).direction === "rtl" ? "rtl" : "ltr")
      const path = ancestorIds(model.byId, selected)
      setExpandedIds((current) => [...new Set([...current, ...path])])
      setQuery("")
      setSearchExpansion(undefined)
    }
    setOpen(next)
  }

  function select(next: string) {
    if (!open || disabled) return
    changeOpen(false)
    if (next === selectedId) return
    if (value === undefined) setLocalValue(next)
    onValueChange?.(next)
  }

  return (
    <div className={clsx("limo-selection-field", className)}>
      <span id={id + "-label"} className="limo-field-label">
        {label}
      </span>
      {name && selected && selectedId !== null && (
        <input type="hidden" name={name} value={selectedId} disabled={disabled} />
      )}
      <Popover
        open={open && !disabled}
        onOpenChange={changeOpen}
        align="start"
        dir={direction}
        initialFocus={search}
        title={label}
        className="limo-tree-select-popup"
        trigger={
          <Button
            ref={trigger}
            variant="secondary"
            disabled={disabled}
            className="limo-tree-select-trigger"
            aria-labelledby={id + "-label " + id + "-value"}
          >
            <span id={id + "-value"} data-placeholder={!selected || undefined}>
              {selected?.label ?? words.placeholder}
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </Button>
        }
      >
        <Input
          ref={search}
          type="search"
          aria-label={words.searchLabel}
          placeholder={words.searchLabel}
          value={query}
          onValueChange={(next) => {
            setQuery(next)
            setSearchExpansion(undefined)
          }}
        />
        {shown.length > 0 ? (
          <div className="limo-tree-select-options" ref={open ? revealSelected : undefined}>
            <TreeView
              label={label}
              items={shown}
              selectedId={selectedId}
              expandedIds={filtered ? (searchExpansion ?? filtered.expandedIds) : expandedIds}
              onExpandedChange={filtered ? setSearchExpansion : setExpandedIds}
              onItemActivate={select}
            />
          </div>
        ) : (
          <p className="limo-tree-select-empty" role="status">
            {filtered ? words.noResults : words.noItems}
          </p>
        )}
      </Popover>
    </div>
  )
}
