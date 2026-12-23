import { useState } from "react"
import { useLimoLocale, type LimoLocale, PromptVariables } from "@limo-ui/react"

const en = {
  template: "Summarize {{document}} for {{audience}}. End with three questions for {{audience}}.",
  document: "Document",
  audience: "Audience",
  release: "release notes",
  support: "support leads",
}
const copy = {
  en,
  "zh-CN": {
    template: "为 {{audience}} 总结 {{document}}。最后给 {{audience}} 提出三个问题。",
    document: "文档",
    audience: "受众",
    release: "版本说明",
    support: "支持团队负责人",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [edits, setEdits] = useState<Record<string, string>>({})
  const values = { document: m.release, audience: m.support, ...edits }
  return (
    <PromptVariables
      template={m.template}
      labels={{ document: m.document, audience: m.audience }}
      value={values}
      onChange={(next) =>
        setEdits((previous) => ({
          ...previous,
          ...Object.fromEntries(
            Object.entries(next).filter(([key, val]) => values[key as keyof typeof values] !== val),
          ),
        }))
      }
    />
  )
}
