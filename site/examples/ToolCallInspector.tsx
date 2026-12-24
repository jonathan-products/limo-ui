import { useLimoLocale, type LimoLocale, ToolCallInspector, type InspectedToolCall } from "@limo-ui/react"

const en = {
  read: "Read brief",
  save: "Save summary",
  locked: "The sample draft is locked.",
}
const copy = {
  en,
  "zh-CN": {
    read: "读取简报",
    save: "保存摘要",
    locked: "示例草稿已锁定。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const calls: InspectedToolCall[] = [
    {
      id: "read",
      name: m.read,
      status: "completed",
      input: '{ "file": "brief.md" }',
      output: '{ "lines": 24 }',
      durationMs: 23,
    },
    {
      id: "save",
      name: m.save,
      status: "failed",
      input: '{ "file": "summary.md" }',
      error: m.locked,
      durationMs: 5,
    },
  ]
  return <ToolCallInspector calls={calls} />
}
