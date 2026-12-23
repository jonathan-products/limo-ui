import { useState } from "react"
import { ConversationHistory, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  design: "Design review notes",
  test: "Prototype scenarios",
  report: "Monthly report outline",
  today: "Today",
  yesterday: "Yesterday",
  lastWeek: "Last week",
}
const messages = {
  en,
  "zh-CN": {
    design: "设计审阅笔记",
    test: "原型使用场景",
    report: "月报大纲",
    today: "今天",
    yesterday: "昨天",
    lastWeek: "上周",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [current, setCurrent] = useState("design")
  const items = [
    { id: "design", title: copy.design, detail: copy.today },
    { id: "test", title: copy.test, detail: copy.yesterday },
    { id: "report", title: copy.report, detail: copy.lastWeek },
  ]
  return <ConversationHistory items={items} currentId={current} onSelect={setCurrent} />
}
