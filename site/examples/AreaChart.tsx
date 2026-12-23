import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { AreaChart } from "@limo-ui/react"

const data = [
  { label: "Mon", value: 28 },
  { label: "Tue", value: 32 },
  { label: "Wed", value: 13 },
  { label: "Thu", value: 41 },
  { label: "Fri", value: 47 },
]

const en = { label: "Area Chart", days: ["Mon", "Tue", "Wed", "Thu", "Fri"] }
const messages = {
  en,
  "zh-CN": { label: "面积图", days: ["周一", "周二", "周三", "周四", "周五"] },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <AreaChart
      label={copy.label}
      data={data.map((item, index) => ({ ...item, label: copy.days[index] }))}
    />
  )
}
