import { useState } from "react"
import { SortableList, type SortableItem } from "@limo-ui/react"

export default function Example() {
  const [items, setItems] = useState<SortableItem[]>([
    { id: "welcome", label: "Welcome the team" },
    { id: "review", label: "Review the draft" },
    { id: "publish", label: "Publish the notes", description: "Share action items and follow-ups." },
  ])
  return <SortableList items={items} label="Meeting agenda" onReorder={setItems} />
}
