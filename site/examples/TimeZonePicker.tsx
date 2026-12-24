import { useLimoLocale, type LimoLocale, TimeZonePicker } from "@limo-ui/react"

const en = {
  "Workspace time zone": "Workspace time zone",
  "Find a time zone": "Find a time zone",
  "No matching options": "No matching options",
}
const copy = {
  en,
  "zh-CN": {
    "Workspace time zone": "工作区时区",
    "Find a time zone": "查找时区",
    "No matching options": "没有匹配选项",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function TimeZonePickerExample() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <TimeZonePicker
      label={t("Workspace time zone")}
      placeholder={t("Find a time zone")}
      emptyMessage={t("No matching options")}
    />
  )
}
