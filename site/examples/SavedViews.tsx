import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SavedViews, type SavedView } from "@limo-ui/react"
import { useState } from "react"

const en = {
  "All issues": "All issues",
  "Assigned to me": "Assigned to me",
  "Saved issue view": "Saved issue view",
}
const copy = {
  en,
  "zh-CN": {
    "All issues": "所有问题",
    "Assigned to me": "分配给我",
    "Saved issue view": "已保存的议题视图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function SavedViewsExample() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [views, setViews] = useState<SavedView[]>([
    { id: "all", label: "All issues", protected: true },
    { id: "assigned", label: "Assigned to me" },
  ])
  const [selected, setSelected] = useState("all")
  return (
    <SavedViews
      label={t("Saved issue view")}
      views={views.map((view) => ({
        ...view,
        label:
          view.id === "all" ? t("All issues") : view.id === "assigned" ? t("Assigned to me") : view.label,
      }))}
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
