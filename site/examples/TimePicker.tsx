import { useLimoLocale, type LimoLocale, TimePicker } from "@limo-ui/react"

const en = {
  "Focus session": "Focus session",
}
const copy = {
  en,
  "zh-CN": {
    "Focus session": "专注时段",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function TimePickerExample() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return <TimePicker label={t("Focus session")} defaultValue="09:30" min="08:00" max="18:00" step={900} />
}
