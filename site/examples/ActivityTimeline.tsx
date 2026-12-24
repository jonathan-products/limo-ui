import { ActivityTimeline, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const items = [
  { id: "upload", dateTime: "2026-12-16T09:45:00+08:00" },
  { id: "review", dateTime: "2026-12-16T10:20:00+08:00" },
  { id: "publish", dateTime: "2026-12-16T14:10:00+08:00" },
] as const

type Copy = {
  label: string
  empty: string
  items: Record<(typeof items)[number]["id"], { title: string; timeLabel: string; details?: string }>
}

const messages: Record<LimoLocale, Copy> = {
  en: {
    label: "Activity",
    empty: "No recent activity",
    items: {
      upload: { title: "Mira uploaded a workbook", timeLabel: "Dec 16, 09:45" },
      review: { title: "Avery requested a review", timeLabel: "Dec 16, 10:20", details: "Design brief" },
      publish: { title: "Sam published the notes", timeLabel: "Dec 16, 14:10" },
    },
  },
  "zh-CN": {
    label: "动态",
    empty: "暂无近期动态",
    items: {
      upload: { title: "Mira 上传了工作簿", timeLabel: "12 月 16 日 09:45" },
      review: { title: "Avery 请求了评审", timeLabel: "12 月 16 日 10:20", details: "设计需求简报" },
      publish: { title: "Sam 发布了笔记", timeLabel: "12 月 16 日 14:10" },
    },
  },
}

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <ActivityTimeline
      label={copy.label}
      emptyLabel={copy.empty}
      items={items.map((item) => ({ ...item, ...copy.items[item.id] }))}
    />
  )
}
