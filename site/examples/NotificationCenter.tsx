import { useState } from "react"
import { useLimoLocale, type LimoLocale, NotificationCenter } from "@limo-ui/react"

const en = {
  review: "Review assigned",
  reviewDetail: "Mira asked you to check the title.",
  publish: "Notes published",
  publishDetail: "The notes are ready for the team.",
  label: "Notifications",
}
const copy = {
  en,
  "zh-CN": {
    review: "已分配审查",
    reviewDetail: "Mira 请你检查标题。",
    publish: "笔记已发布",
    publishDetail: "团队现在可以查看笔记。",
    label: "通知",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const initialItems = [
  { id: "review", title: "Review assigned", detail: "Mira asked you to check the title.", read: false },
  { id: "publish", title: "Notes published", detail: "The notes are ready for the team.", read: true },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [items, setItems] = useState(initialItems)
  return (
    <NotificationCenter
      label={m.label}
      items={items.map((item) => ({
        ...item,
        title: item.id === "review" ? m.review : m.publish,
        detail: item.id === "review" ? m.reviewDetail : m.publishDetail,
      }))}
      onMarkRead={(id) =>
        setItems((previous) => previous.map((item) => (item.id === id ? { ...item, read: true } : item)))
      }
    />
  )
}
