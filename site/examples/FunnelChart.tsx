import { FunnelChart, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  visitors: "Visitors",
  trials: "Trials",
  active: "Active",
  paid: "Paid",
  label: "Funnel Chart",
}
const messages = {
  en,
  "zh-CN": {
    visitors: "访客",
    trials: "试用",
    active: "活跃",
    paid: "付费",
    label: "漏斗图",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const data = [
    { label: copy.visitors, value: 900 },
    { label: copy.trials, value: 510 },
    { label: copy.active, value: 260 },
    { label: copy.paid, value: 98 },
  ]
  return <FunnelChart label={copy.label} data={data} />
}
