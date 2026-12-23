import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { CombinedChart } from "@limo-ui/react"

const en = { label: "Sales and targets", months: ["January", "February", "March"] }
const messages = {
  en,
  "zh-CN": { label: "销售额与目标", months: ["一月", "二月", "三月"] },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <CombinedChart
      label={copy.label}
      data={[
        { id: "months0", label: copy.months[0], value: 22, comparison: 28 },
        { id: "months1", label: copy.months[1], value: 30, comparison: 30 },
        { id: "months2", label: copy.months[2], value: 46, comparison: 32 },
      ]}
    />
  )
}
