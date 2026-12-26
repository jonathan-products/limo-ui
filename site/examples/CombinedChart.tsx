import { CombinedChart, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  label: "Sales and targets",
  months: ["January", "February", "March", "April", "May", "June"],
  value: "Sales",
  comparison: "Target",
  missing: "No data",
}
const messages = {
  en,
  "zh-CN": {
    label: "销售额与目标",
    months: ["一月", "二月", "三月", "四月", "五月", "六月"],
    value: "销售额",
    comparison: "目标",
    missing: "缺失",
  },
} satisfies Record<LimoLocale, typeof en>
const sales = [22, 30, 46, null, 41, 52]
const targets = [28, 30, null, 36, 46, 48]

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <CombinedChart
      label={copy.label}
      labels={copy}
      formatValue={(value) => "$" + value + ",000"}
      data={copy.months.map((label, i) => ({
        id: "months" + i,
        label,
        tick: label.slice(0, 3),
        value: sales[i],
        comparison: targets[i],
      }))}
    />
  )
}
