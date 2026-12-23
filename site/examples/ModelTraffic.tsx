import { useLimoLocale, type LimoLocale, ModelTraffic } from "@limo-ui/react"

const en = {
  general: "General",
  reasoning: "Reasoning",
  vision: "Vision",
  traffic: "Model traffic",
}
const copy = {
  en,
  "zh-CN": {
    general: "通用",
    reasoning: "推理",
    vision: "视觉",
    traffic: "模型流量",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <ModelTraffic
      label={m.traffic}
      models={[
        { id: "a", label: m.general, requests: 1200, errors: 4 },
        { id: "b", label: m.reasoning, requests: 480, errors: 8 },
        { id: "c", label: m.vision, requests: 180, errors: 0 },
      ]}
    />
  )
}
