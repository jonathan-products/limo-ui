import { useState } from "react"
import { NotificationCenter } from "@limo-ui/react"

const initialItems = [
  { id: "review", title: "Review assigned", detail: "Mira asked you to check the title.", read: false },
  { id: "publish", title: "Notes published", detail: "The notes are ready for the team.", read: true },
]

export default function Example() {
  const [items, setItems] = useState(initialItems)
  return (
    <NotificationCenter
      items={items}
      onMarkRead={(id) =>
        setItems((previous) => previous.map((item) => (item.id === id ? { ...item, read: true } : item)))
      }
    />
  )
}
