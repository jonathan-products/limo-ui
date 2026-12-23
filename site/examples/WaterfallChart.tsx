import { useLimoLocale, type LimoLocale, WaterfallChart } from "@limo-ui/react"

const data = [
  { id: "opening", label: "Opening", value: 42 },
  { id: "sales", label: "Sales", value: 33 },
  { id: "refunds", label: "Refunds", value: -15 },
  { id: "renewals", label: "Renewals", value: 10 },
]

const en = {
  Opening: "Opening",
  Sales: "Sales",
  Refunds: "Refunds",
  Renewals: "Renewals",
  "Waterfall Chart": "Waterfall Chart",
}
const copy = {
  en,
  "zh-CN": {
    Opening: "期初",
    Sales: "销售",
    Refunds: "退款",
    Renewals: "续订",
    "Waterfall Chart": "瀑布图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <WaterfallChart
      label={t("Waterfall Chart")}
      data={data.map((item) => ({ ...item, label: t(item.label as keyof typeof en) }))}
    />
  )
}
