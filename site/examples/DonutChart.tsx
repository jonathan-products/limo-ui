import { DonutChart, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  paid: "Paid",
  organic: "Organic",
  direct: "Direct",
  title: "Donut Chart",
}
const messages = {
  en,
  "zh-CN": {
    paid: "付费",
    organic: "自然",
    direct: "直接",
    title: "环形图",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const data = [
    { label: copy.paid, value: 26 },
    { label: copy.organic, value: 50 },
    { label: copy.direct, value: 24 },
  ]
  return <DonutChart label={copy.title} data={data} />
}
