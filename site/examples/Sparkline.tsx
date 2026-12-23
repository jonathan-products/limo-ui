import { useLimoLocale, type LimoLocale, Sparkline } from "@limo-ui/react"

const data = [
  { label: "Mon", value: 18 },
  { label: "Tue", value: 24 },
  { label: "Wed", value: 23 },
  { label: "Thu", value: 42 },
  { label: "Fri", value: 36 },
]

const en = {
  Mon: "Mon",
  Tue: "Tue",
  Wed: "Wed",
  Thu: "Thu",
  Fri: "Fri",
  Sparkline: "Sparkline",
}
const copy = {
  en,
  "zh-CN": {
    Mon: "周一",
    Tue: "周二",
    Wed: "周三",
    Thu: "周四",
    Fri: "周五",
    Sparkline: "迷你趋势图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <Sparkline
      label={t("Sparkline")}
      data={data.map((item) => ({ ...item, label: t(item.label as keyof typeof en) }))}
    />
  )
}
