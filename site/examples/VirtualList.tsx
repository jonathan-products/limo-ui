import { useLimoLocale, type LimoLocale, VirtualList } from "@limo-ui/react"

const topics = ["Document review", "Accessibility", "Design tokens", "Desktop prototype"]
const items = Array.from({ length: 1200 }, (_, index) => ({
  id: index + 1,
  title: topics[index % topics.length],
}))

const en = {
  "Document review": "Document review",
  Accessibility: "Accessibility",
  "Design tokens": "Design tokens",
  "Desktop prototype": "Desktop prototype",
  "Activity history": "Activity history",
  "No items": "No items",
}
const copy = {
  en,
  "zh-CN": {
    "Document review": "文档审查",
    Accessibility: "无障碍",
    "Design tokens": "设计令牌",
    "Desktop prototype": "桌面端原型",
    "Activity history": "活动记录",
    "No items": "暂无项目",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function VirtualListExample() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <VirtualList
      label={t("Activity history")}
      items={items}
      emptyMessage={t("No items")}
      height={176}
      itemHeight={35}
      getKey={(item) => item.id}
      renderItem={(item) => "#" + item.id + " · " + t(item.title as keyof typeof en)}
    />
  )
}
