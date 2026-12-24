import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { StructuredOutputViewer } from "@limo-ui/react"

const en = {
  label: "Structured run result",
}
const copy = {
  en,
  "zh-CN": {
    label: "结构化运行结果",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const output = {
  status: "complete",
  sources: 3,
  result: { theme: "Soft", checks: ["contrast", "focus", "reduced motion"], passed: true },
}

export default function StructuredOutputViewerExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  return <StructuredOutputViewer label={text.label} value={output} />
}
