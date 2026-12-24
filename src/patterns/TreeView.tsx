"use client"

import { Collapsible } from "@base-ui/react/collapsible"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRowSelection } from "../useRowSelection.js"

import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ChevronRight } from "lucide-react"
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react"

export interface TreeViewItem {
  /** A unique ID across the tree. */
  id: string
  label: string
  /** Supplemental accessible text that leaves the item label unchanged. */
  description?: string
  /** Decorative content, such as an icon. */
  icon?: ReactNode
  children?: readonly TreeViewItem[]
}

export interface TreeViewProps {
  label: string
  items: readonly TreeViewItem[]
  selectedId?: string | null
  defaultSelectedId?: string
  onSelectedChange?: (id: string) => void
  /** Fires on an explicit row selection, including activation of the selected row. */
  onItemActivate?: (id: string) => void
  expandedIds?: readonly string[]
  defaultExpandedIds?: readonly string[]
  onExpandedChange?: (ids: string[]) => void
  className?: string
}

interface TreeNode {
  item: TreeViewItem
  parent?: TreeNode
  children: TreeNode[]
  level: number
  order: number
}

function buildTree(items: readonly TreeViewItem[]) {
  const nodes = new Map<string, TreeNode>()
  function build(branch: readonly TreeViewItem[], parent?: TreeNode): TreeNode[] {
    const result: TreeNode[] = []
    for (const item of branch) {
      if (!item.id || !item.label || nodes.has(item.id)) continue
      const node: TreeNode = {
        item,
        parent,
        children: [],
        level: (parent?.level ?? 0) + 1,
        order: nodes.size,
      }
      nodes.set(item.id, node)
      node.children = build(item.children ?? [], node)
      result.push(node)
    }
    return result
  }
  return { roots: build(items), nodes }
}

function visibleNodes(roots: readonly TreeNode[], expanded: ReadonlySet<string>) {
  const visible: TreeNode[] = []
  function visit(branch: readonly TreeNode[]) {
    for (const node of branch) {
      visible.push(node)
      if (expanded.has(node.item.id)) visit(node.children)
    }
  }
  visit(roots)
  return visible
}

function visibleAncestor(node: TreeNode | undefined, visible: ReadonlyMap<string, TreeNode>) {
  let candidate = node
  while (candidate && !visible.has(candidate.item.id)) candidate = candidate.parent
  return candidate
}

function useTreeSearch() {
  const search = useRef({ text: "", time: 0 })
  return function find(key: string, time: number, visible: readonly TreeNode[], index: number) {
    const lower = key.toLocaleLowerCase()
    const previous = time - search.current.time < 600 ? search.current.text : ""
    const next = previous + lower
    const prefix = [...next].every((character) => character === lower) ? lower : next
    const ordered = [...visible.slice(index + 1), ...visible.slice(0, index + 1)]
    const match = (text: string) =>
      ordered.find(({ item }) => item.label.toLocaleLowerCase().startsWith(text))
    const found = match(prefix)
    search.current = { text: found ? prefix : lower, time }
    return found ?? match(lower)
  }
}

interface TreeRowsProps {
  nodes: readonly TreeNode[]
  domId: (node: TreeNode) => string
  selectedId: string | null
  activeId?: string
  expanded: ReadonlySet<string>
  onClick: (node: TreeNode, disclose: boolean) => void
}

function TreeRows(props: TreeRowsProps) {
  const { nodes, domId, selectedId, activeId, expanded, onClick } = props
  return nodes.map((node, index) => {
    const { item, children, level } = node
    const id = domId(node)
    const branch = children.length > 0
    const open = branch && expanded.has(item.id)
    return (
      <div
        key={item.id}
        id={id}
        role="treeitem"
        aria-describedby={item.description ? id + "-description" : undefined}
        aria-selected={selectedId === item.id}
        aria-expanded={branch ? open : undefined}
        aria-level={level}
        aria-posinset={index + 1}
        aria-setsize={nodes.length}
      >
        <div
          className="limo-tree-row"
          data-active={activeId === item.id ? "" : undefined}
          data-selected={selectedId === item.id ? "" : undefined}
          style={{ "--limo-tree-depth": Math.min(level - 1, 6) } as CSSProperties}
          onClick={() => onClick(node, false)}
        >
          {branch ? (
            <span
              className="limo-tree-disclosure"
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation()
                onClick(node, true)
              }}
            >
              <ChevronRight size={16} />
            </span>
          ) : (
            <span className="limo-tree-spacer" aria-hidden="true" />
          )}
          {item.icon != null && (
            <span className="limo-tree-icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span>{item.label}</span>
        </div>
        {item.description && (
          <span id={id + "-description"} hidden>
            {item.description}
          </span>
        )}
        {branch && (
          <Collapsible.Root open={open}>
            <Collapsible.Panel className="limo-tree-branch" aria-hidden={!open || undefined}>
              <div role="group">
                <TreeRows {...props} nodes={children} />
              </div>
            </Collapsible.Panel>
          </Collapsible.Root>
        )}
      </div>
    )
  })
}

const treeMessages = { en: { empty: "No items" }, "zh-CN": { empty: "暂无项目" } } satisfies Record<
  LimoLocale,
  { empty: string }
>

export function TreeView({
  label,
  items,
  selectedId,
  defaultSelectedId,
  onSelectedChange,
  onItemActivate,
  expandedIds,
  defaultExpandedIds = [],
  onExpandedChange,
  className,
}: TreeViewProps) {
  const { locale } = useLimoLocale()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const itemsRef = useRef<HTMLDivElement>(null)
  const [focusId, setFocusId] = useState<string>()
  const [localSelected, setLocalSelected] = useState(defaultSelectedId ?? null)
  const [localExpanded, setLocalExpanded] = useState(defaultExpandedIds)
  const selected = selectedId === undefined ? localSelected : selectedId
  const expanded = useMemo(() => new Set(expandedIds ?? localExpanded), [expandedIds, localExpanded])
  const { roots, nodes } = useMemo(() => buildTree(items), [items])
  const visible = useMemo(() => visibleNodes(roots, expanded), [roots, expanded])
  const byVisibleId = useMemo(() => new Map(visible.map((node) => [node.item.id, node])), [visible])
  const initial = (selected !== null ? byVisibleId.get(selected) : undefined) ?? visible[0]
  const active =
    visibleAncestor(focusId === undefined ? undefined : nodes.get(focusId), byVisibleId) ?? initial
  const currentId = active?.item.id
  const find = useTreeSearch()
  useRowSelection(itemsRef, '.limo-tree-row[data-selected]:not([aria-hidden="true"] *)', selected, visible)

  useEffect(() => {
    if (focusId !== undefined && currentId !== focusId) setFocusId(currentId)
  }, [currentId, focusId])

  function domId(node: TreeNode) {
    return id + "-" + node.order
  }

  function activate({ item }: TreeNode) {
    if (selected !== item.id) {
      if (selectedId === undefined) setLocalSelected(item.id)
      onSelectedChange?.(item.id)
    }
    onItemActivate?.(item.id)
  }

  function toggle({ item }: TreeNode) {
    const next = expanded.has(item.id)
      ? [...expanded].filter((key) => key !== item.id)
      : [...expanded, item.id]
    if (expandedIds === undefined) setLocalExpanded(next)
    onExpandedChange?.(next)
  }

  function move(node?: TreeNode) {
    if (!node) return
    setFocusId(node.item.id)
    root.current?.ownerDocument
      .getElementById(domId(node))
      ?.firstElementChild?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!active || event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return
    const index = visible.indexOf(active)
    const open = expanded.has(active.item.id)
    let target: TreeNode | undefined
    switch (event.key) {
      case "ArrowDown":
        target = visible[index + 1]
        break
      case "ArrowUp":
        target = visible[index - 1]
        break
      case "Home":
        target = visible[0]
        break
      case "End":
        target = visible.at(-1)
        break
      case "ArrowRight":
      case "ArrowLeft": {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        const forward = rtl ? "ArrowLeft" : "ArrowRight"
        if (event.key === forward) {
          if (open) target = active.children[0]
          else if (active.children.length > 0) toggle(active)
        } else if (active.children.length > 0 && open) {
          toggle(active)
        } else {
          target = active.parent
        }
        break
      }
      case "Enter":
      case " ":
        if (!event.repeat) activate(active)
        break
      default:
        if (event.key.length !== 1) return
        target = find(event.key, event.timeStamp, visible, index)
    }
    event.preventDefault()
    move(target)
  }

  return (
    <div
      ref={root}
      className={clsx("limo-tree", className)}
      role={active ? "tree" : "group"}
      aria-label={label}
      aria-activedescendant={active ? domId(active) : undefined}
      tabIndex={active ? 0 : -1}
      onFocus={() => move(initial)}
      onKeyDown={onKeyDown}
    >
      <AdaptiveHeight>
        <div className="limo-tree-items" ref={itemsRef}>
          {active ? (
            <TreeRows
              nodes={roots}
              domId={domId}
              activeId={currentId}
              selectedId={selected}
              expanded={expanded}
              onClick={(node, disclose) => {
                root.current?.focus({ preventScroll: true })
                move(node)
                if (disclose) toggle(node)
                else activate(node)
              }}
            />
          ) : (
            <div className="limo-tree-empty" role="status">
              {treeMessages[locale].empty}
            </div>
          )}
        </div>
      </AdaptiveHeight>
    </div>
  )
}
