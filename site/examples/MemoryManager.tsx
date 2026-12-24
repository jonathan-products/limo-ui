import { useState } from "react"
import { useLimoLocale, type LimoLocale, MemoryManager } from "@limo-ui/react"

const en = {
  toneLabel: "Writing",
  toneText: "Use concise summaries with clear next steps.",
  timezoneLabel: "Workspace",
  timezoneText: "Schedule reports in UTC.",
}
const copy = {
  en,
  "zh-CN": {
    toneLabel: "写作",
    toneText: "使用简洁的摘要，并明确下一步。",
    timezoneLabel: "工作区",
    timezoneText: "使用 UTC 安排报告。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [memories, setMemories] = useState([
    { id: "tone", label: "Writing", text: "Use concise summaries with clear next steps." },
    { id: "timezone", label: "Workspace", text: "Schedule reports in UTC." },
  ])
  return (
    <MemoryManager
      memories={memories.map((memory) => ({
        ...memory,
        label: memory.id === "tone" ? m.toneLabel : m.timezoneLabel,
        text: memory.id === "tone" ? m.toneText : m.timezoneText,
        searchAliases:
          memory.id === "tone"
            ? [
                copy.en.toneLabel + " " + copy.en.toneText,
                copy["zh-CN"].toneLabel + " " + copy["zh-CN"].toneText,
              ]
            : [
                copy.en.timezoneLabel + " " + copy.en.timezoneText,
                copy["zh-CN"].timezoneLabel + " " + copy["zh-CN"].timezoneText,
              ],
      }))}
      onRemove={(id) => setMemories((entries) => entries.filter((entry) => entry.id !== id))}
    />
  )
}
