import { useState } from "react"
import { useLimoLocale, type LimoLocale, SortableList, type SortableItem } from "@limo-ui/react"

const en = {
  "Welcome the team": "Welcome the team",
  "Review the draft": "Review the draft",
  "Publish the notes": "Publish the notes",
  "Share action items and follow-ups.": "Share action items and follow-ups.",
  "Meeting agenda": "Meeting agenda",
}
const copy = {
  en,
  "zh-CN": {
    "Welcome the team": "欢迎团队",
    "Review the draft": "审查草稿",
    "Publish the notes": "发布笔记",
    "Share action items and follow-ups.": "分享行动项与后续事项。",
    "Meeting agenda": "会议议程",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [items, setItems] = useState<SortableItem[]>([
    { id: "welcome", label: "Welcome the team" },
    { id: "review", label: "Review the draft" },
    { id: "publish", label: "Publish the notes", description: "Share action items and follow-ups." },
  ])
  return (
    <SortableList
      items={items.map((item) => ({
        ...item,
        label: t(item.label as keyof typeof en),
        description:
          typeof item.description === "string" ? t(item.description as keyof typeof en) : item.description,
      }))}
      label={t("Meeting agenda")}
      moveLabel={(item, direction) =>
        locale === "zh-CN"
          ? `${direction === "up" ? "上移" : "下移"} ${item.label}`
          : `Move ${item.label} ${direction}`
      }
      onReorder={(next) =>
        setItems((previous) => next.map(({ id }) => previous.find((item) => item.id === id)!))
      }
    />
  )
}
