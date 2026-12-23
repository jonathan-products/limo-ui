import { useLimoLocale, type LimoLocale, MetricCard } from "@limo-ui/react"

const en = {
  label: "Orders this week",
  change: "+12% from last week",
}
const copy = {
  en,
  "zh-CN": {
    label: "本周订单",
    change: "较上周 +12%",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return <MetricCard label={m.label} value="1,284" change={m.change} trend="up" />
}
