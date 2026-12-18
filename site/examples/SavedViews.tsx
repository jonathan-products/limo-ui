import { SavedViews, type SavedView } from "@limo-ui/react"
import { useState } from "react"

export default function SavedViewsExample() {
  const [views, setViews] = useState<SavedView[]>([
    { id: "all", label: "All issues", protected: true },
    { id: "assigned", label: "Assigned to me" },
  ])
  const [selected, setSelected] = useState("all")
  return (
    <SavedViews
      label="Saved issue view"
      views={views}
      value={selected}
      onValueChange={setSelected}
      onSave={(label) => {
        const id = crypto.randomUUID()
        setViews((items) => [...items, { id, label }])
        setSelected(id)
      }}
      onRemove={(id) => {
        setViews((items) => items.filter((view) => view.id !== id))
        setSelected("all")
      }}
    />
  )
}
