"use client"

import { clsx } from "clsx"
import { ArrowDown, ArrowUp } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { ReorderList } from "../ReorderList.js"
import { Button } from "../controls/actions.js"
import { Card } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  moveToColumn: (title: string) => `Move ${title} to column`,
  empty: "No cards",
  move: (label: string, direction: "up" | "down") => `Move ${label} ${direction}`,
}
const messages = {
  en,
  "zh-CN": {
    moveToColumn: (title: string) => `将 ${title} 移至列`,
    empty: "暂无卡片",
    move: (label: string, direction: "up" | "down") =>
      `${direction === "up" ? "向上" : "向下"}移动 ${label}`,
  },
} satisfies Record<LimoLocale, typeof en>

export interface KanbanColumn {
  id: string
  title: string
}

export interface KanbanCard {
  id: string
  title: string
  columnId: string
  description?: ReactNode
}

export interface KanbanBoardProps {
  columns: readonly KanbanColumn[]
  cards: readonly KanbanCard[]
  onMove: (cardId: string, columnId: string) => void
  moveLabel?: (card: KanbanCard) => string
  emptyLabel?: string
  className?: string
}

export function KanbanBoard({
  columns,
  cards,
  onMove,
  moveLabel: providedMoveLabel,
  emptyLabel,
  className,
}: KanbanBoardProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const moveLabel = providedMoveLabel ?? ((card: KanbanCard) => copy.moveToColumn(card.title))
  const prefix = useId()
  const dragging = useRef<KanbanCard | null>(null)
  const pendingFocus = useRef<{ cardId: string; columnId: string } | null>(null)
  const [target, setTarget] = useState<string>()
  const pickerId = (id: string) => `${prefix}-${id}`

  useLayoutEffect(() => {
    const requested = pendingFocus.current
    if (
      !requested ||
      !cards.some(({ id, columnId }) => id === requested.cardId && columnId === requested.columnId)
    )
      return
    pendingFocus.current = null
    document.getElementById(`${prefix}-${requested.cardId}`)?.focus()
  }, [cards, prefix])

  function clearDrag() {
    dragging.current = null
    setTarget(undefined)
  }

  function move(card: KanbanCard, columnId: string, focus: boolean) {
    if (card.columnId === columnId || !columns.some(({ id }) => id === columnId)) return
    if (focus) pendingFocus.current = { cardId: card.id, columnId }
    onMove(card.id, columnId)
  }

  return (
    <div className={clsx("limo-kanban", className)}>
      {columns.map((column) => {
        const contents = cards.filter(({ columnId }) => columnId === column.id)
        return (
          <section
            key={column.id}
            aria-label={column.title}
            className="limo-kanban-column"
            data-drop-target={target === column.id ? "" : undefined}
            onDragOver={(event) => {
              if (!dragging.current || dragging.current.columnId === column.id) return
              event.preventDefault()
              event.dataTransfer.dropEffect = "move"
              setTarget(column.id)
            }}
            onDragLeave={(event) => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                setTarget((previous) => (previous === column.id ? undefined : previous))
              }
            }}
            onDrop={(event) => {
              const card = dragging.current
              clearDrag()
              if (!card) return
              event.preventDefault()
              move(card, column.id, false)
            }}
          >
            <Heading level={3} size="sm">
              {column.title}
            </Heading>
            {contents.length ? (
              <ul>
                {contents.map((card) => (
                  <li key={card.id}>
                    <Card
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move"
                        event.dataTransfer.setData("application/x-limo-card", card.id)
                        dragging.current = card
                      }}
                      onDragEnd={clearDrag}
                    >
                      <Text weight="semibold" size="sm">
                        {card.title}
                      </Text>
                      {card.description != null && (
                        <Text size="sm" tone="muted">
                          {card.description}
                        </Text>
                      )}
                      <select
                        id={pickerId(card.id)}
                        aria-label={moveLabel(card)}
                        className="limo-planning-select"
                        value={column.id}
                        onChange={(event) => move(card, event.currentTarget.value, true)}
                      >
                        {columns.map(({ id, title }) => (
                          <option key={id} value={id}>
                            {title}
                          </option>
                        ))}
                      </select>
                    </Card>
                  </li>
                ))}
              </ul>
            ) : (
              <Text size="sm" tone="muted">
                {emptyLabel ?? copy.empty}
              </Text>
            )}
          </section>
        )
      })}
    </div>
  )
}

export interface SortableItem {
  id: string
  label: string
  description?: ReactNode
}

export interface SortableListProps {
  items: readonly SortableItem[]
  label: string
  onReorder: (items: SortableItem[]) => void
  moveLabel?: (item: SortableItem, direction: "up" | "down") => string
  className?: string
}

export function SortableList({
  items,
  label,
  onReorder,
  moveLabel: providedMoveLabel,
  className,
}: SortableListProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const moveLabel =
    providedMoveLabel ??
    ((item: SortableItem, direction: "up" | "down") => copy.move(item.label, direction))
  const dragId = useRef<string | null>(null)
  const [target, setTarget] = useState<string>()

  function reorder(id: string, next: number) {
    const current = items.findIndex((item) => item.id === id)
    if (current < 0 || next < 0 || next >= items.length || current === next) return
    const others = items.filter((item) => item.id !== id)
    onReorder([...others.slice(0, next), items[current], ...others.slice(next)])
  }

  function clearDrag() {
    dragId.current = null
    setTarget(undefined)
  }

  return (
    <ReorderList items={items} aria-label={label} className={clsx("limo-sortable-list", className)}>
      {items.map((item, index) => (
        <li
          key={item.id}
          draggable
          data-drop-target={target === item.id ? "" : undefined}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move"
            event.dataTransfer.setData("application/x-limo-sortable", item.id)
            dragId.current = item.id
          }}
          onDragOver={(event) => {
            if (!dragId.current || dragId.current === item.id) return
            event.preventDefault()
            event.dataTransfer.dropEffect = "move"
            setTarget(item.id)
          }}
          onDragLeave={(event) => {
            if (
              !(event.relatedTarget instanceof Node) ||
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              setTarget((previous) => (previous === item.id ? undefined : previous))
            }
          }}
          onDragEnd={clearDrag}
          onDrop={(event) => {
            const dragged = dragId.current
            clearDrag()
            if (dragged === null) return
            event.preventDefault()
            reorder(dragged, index)
          }}
        >
          <div>
            <Text size="sm" weight="medium">
              {item.label}
            </Text>
            {item.description != null && (
              <Text size="sm" tone="muted">
                {item.description}
              </Text>
            )}
          </div>
          <div className="limo-sortable-actions">
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              aria-label={moveLabel(item, "up")}
              aria-disabled={index === 0 || undefined}
              onClick={() => reorder(item.id, index - 1)}
            >
              <ArrowUp size={16} aria-hidden />
            </Button>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              aria-label={moveLabel(item, "down")}
              aria-disabled={index === items.length - 1 || undefined}
              onClick={() => reorder(item.id, index + 1)}
            >
              <ArrowDown size={16} aria-hidden />
            </Button>
          </div>
        </li>
      ))}
    </ReorderList>
  )
}
