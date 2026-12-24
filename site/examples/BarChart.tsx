import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { BarChart } from "@limo-ui/react"

const data = [
  { id: "north", label: "North", value: 21 },
  { id: "east", label: "East", value: 33 },
  { id: "central", label: "Central", value: -8 },
  { id: "west", label: "West", value: 23 },
]

const en = { label: "Bar Chart", directions: ["North", "East", "Central", "West"] }
const messages = {
  en,
  "zh-CN": { label: "柱状图", directions: ["北部", "东部", "中部", "西部"] },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <BarChart
      label={copy.label}
      data={data.map((item, index) => ({ ...item, label: copy.directions[index] }))}
    />
  )
}
