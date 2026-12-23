import { useLimoLocale, type LimoLocale, LineChart } from "@limo-ui/react"

const en = {
  title: "Line Chart",
  jan: "Jan",
  feb: "Feb",
  mar: "Mar",
  apr: "Apr",
}
const copy = {
  en,
  "zh-CN": {
    title: "折线图",
    jan: "1 月",
    feb: "2 月",
    mar: "3 月",
    apr: "4 月",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const data = [
  { id: "jan", label: "Jan", value: 16 },
  { id: "feb", label: "Feb", value: 30 },
  { id: "mar", label: "Mar", value: 28 },
  { id: "apr", label: "Apr", value: 51 },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <LineChart
      label={m.title}
      data={data.map((point, index) => ({
        ...point,
        label: m[(["jan", "feb", "mar", "apr"] as const)[index]],
      }))}
    />
  )
}
