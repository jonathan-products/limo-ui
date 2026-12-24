import { ResponseComparison, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  summaryLabel: "Concise",
  summary: "Try an async review and record a short decision summary.",
  structuredLabel: "Structured",
  structured:
    "Share the prototype on Monday. Collect accessibility feedback first, then summarize decisions on Wednesday.",
}
const messages = {
  en,
  "zh-CN": {
    summaryLabel: "简明",
    summary: "尝试异步审阅，并记录简短的决策摘要。",
    structuredLabel: "结构化",
    structured: "周一分享原型。先收集无障碍反馈，再于周三汇总决策。",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <ResponseComparison
      variants={[
        { id: "summary", label: copy.summaryLabel, content: copy.summary },
        { id: "structured", label: copy.structuredLabel, content: copy.structured },
      ]}
      defaultValue="summary"
    />
  )
}
