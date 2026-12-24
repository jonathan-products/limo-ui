import { useLimoLocale, type LimoLocale, TraceFlameGraph } from "@limo-ui/react"

const en = {
  "Report draft": "Report draft",
  Generate: "Generate",
  Retrieve: "Retrieve",
  Write: "Write",
}
const copy = {
  en,
  "zh-CN": {
    "Report draft": "报告草稿",
    Generate: "生成",
    Retrieve: "检索",
    Write: "撰写",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <TraceFlameGraph
      label={t("Report draft")}
      spans={[
        {
          id: "run",
          label: t("Generate"),
          start: 0,
          duration: 580,
          children: [
            { id: "retrieve", label: t("Retrieve"), start: 20, duration: 140 },
            { id: "write", label: t("Write"), start: 170, duration: 410 },
          ],
        },
      ]}
    />
  )
}
