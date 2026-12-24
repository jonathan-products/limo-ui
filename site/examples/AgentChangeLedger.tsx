import { useState } from "react"
import { useLimoLocale, type LimoLocale, AgentChangeLedger, type AgentChange } from "@limo-ui/react"

const en = {
  outline: "Created outline",
  draft: "Wrote first draft",
  summary: "Generated summary",
}
const copy = {
  en,
  "zh-CN": {
    outline: "已创建提纲",
    draft: "已撰写初稿",
    summary: "已生成摘要",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [changes, setChanges] = useState<AgentChange[]>([
    { id: "outline", title: en.outline },
    { id: "draft", title: en.draft, dependsOn: ["outline"] },
    { id: "summary", title: en.summary, dependsOn: ["draft"] },
  ])
  return (
    <AgentChangeLedger
      changes={changes.map((change) => ({
        ...change,
        title: m[change.id as keyof typeof en] ?? change.title,
      }))}
      onUndo={(id, affected) =>
        setChanges((previous) => {
          const undone = new Set([id, ...affected])
          return previous.map((entry) => (undone.has(entry.id) ? { ...entry, undone: true } : entry))
        })
      }
    />
  )
}
