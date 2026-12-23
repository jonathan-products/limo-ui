import { useLimoLocale, type LimoLocale, StatusIndicator } from "@limo-ui/react"

const en = {
  "Backup complete": "Backup complete",
}
const copy = {
  en,
  "zh-CN": {
    "Backup complete": "备份完成",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return <StatusIndicator tone="success">{t("Backup complete")}</StatusIndicator>
}
