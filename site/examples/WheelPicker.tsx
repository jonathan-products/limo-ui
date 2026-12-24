import { useLimoLocale, type LimoLocale, WheelPicker } from "@limo-ui/react"

const intervals = [
  { value: "day", label: "Every day" },
  { value: "weekdays", label: "Weekdays only", disabled: true },
  { value: "week", label: "Every week" },
  { value: "two-weeks", label: "Every two weeks" },
  { value: "month", label: "Every month" },
]

const en = {
  "Every day": "Every day",
  "Weekdays only": "Weekdays only",
  "Every week": "Every week",
  "Every two weeks": "Every two weeks",
  "Every month": "Every month",
  "Review interval": "Review interval",
}
const copy = {
  en,
  "zh-CN": {
    "Every day": "每天",
    "Weekdays only": "仅工作日",
    "Every week": "每周",
    "Every two weeks": "每两周",
    "Every month": "每月",
    "Review interval": "审查周期",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <WheelPicker
      label={t("Review interval")}
      options={intervals.map((item) => ({ ...item, label: t(item.label as keyof typeof en) }))}
      defaultValue="week"
    />
  )
}
