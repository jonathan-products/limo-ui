import { useState } from "react"
import { KanbanBoard } from "@limo-ui/react"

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
  const [cards, setCards] = useState(initialCards)
  return (
    <KanbanBoard
      cards={cards}
      columns={columns}
      onMove={(id, columnId) => {
        setCards((previous) => previous.map((card) => (card.id === id ? { ...card, columnId } : card)))
      }}
    />
  )
}
