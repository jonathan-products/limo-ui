import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RadarChart } from "@limo-ui/react"

const en = {
  Quality: "Quality",
  Cost: "Cost",
  Speed: "Speed",
  Uptime: "Uptime",
  Coverage: "Coverage",
  "Radar Chart": "Radar Chart",
}
const copy = {
  en,
  "zh-CN": {
    Quality: "质量",
    Cost: "成本",
    Speed: "速度",
    Uptime: "运行时间",
    Coverage: "覆盖率",
    "Radar Chart": "雷达图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const data = [
    { label: t("Quality"), value: 76 },
    { label: t("Cost"), value: 48 },
    { label: t("Speed"), value: 83 },
    { label: t("Uptime"), value: 95 },
    { label: t("Coverage"), value: 62 },
  ]
  return <RadarChart label={t("Radar Chart")} data={data} />
}
