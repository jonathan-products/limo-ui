import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RadialChart } from "@limo-ui/react"

const en = {
  Desktop: "Desktop",
  Tablet: "Tablet",
  Mobile: "Mobile",
  "Radial Chart": "Radial Chart",
}
const copy = {
  en,
  "zh-CN": {
    Desktop: "桌面端",
    Tablet: "平板",
    Mobile: "移动端",
    "Radial Chart": "径向图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const data = [
    { id: "desktop", label: t("Desktop"), value: 78 },
    { id: "tablet", label: t("Tablet"), value: 51 },
    { id: "mobile", label: t("Mobile"), value: 92 },
  ]
  return <RadialChart label={t("Radial Chart")} data={data} />
}
