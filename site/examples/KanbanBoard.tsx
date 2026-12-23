import { useState } from "react"
import { useLimoLocale, type LimoLocale, KanbanBoard } from "@limo-ui/react"

const en = {
  planned: "Planned",
  review: "In review",
  done: "Done",
  cover: "Design the cover",
  brief: "Update the brief",
  empty: "No cards",
  move: "Move {title} to column",
}
const copy = {
  en,
  "zh-CN": {
    planned: "已计划",
    review: "审查中",
    done: "已完成",
    cover: "设计封面",
    brief: "更新简报",
    empty: "暂无卡片",
    move: "将 {title} 移至列",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const columns = [
  { id: "planned", title: "Planned" },
  { id: "review", title: "In review" },
  { id: "done", title: "Done" },
]
const initialCards = [
  { id: "cover", title: "Design the cover", columnId: "planned" },
  { id: "brief", title: "Update the brief", columnId: "review" },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [cards, setCards] = useState(initialCards)
  return (
    <KanbanBoard
      emptyLabel={m.empty}
      moveLabel={({ title }) => m.move.replace("{title}", title)}
      cards={cards.map((card) => ({ ...card, title: m[card.id as "cover" | "brief"] }))}
      columns={columns.map((column) => ({
        ...column,
        title: m[column.id as "planned" | "review" | "done"],
      }))}
      onMove={(id, columnId) => {
        setCards((previous) => previous.map((card) => (card.id === id ? { ...card, columnId } : card)))
      }}
    />
  )
}
