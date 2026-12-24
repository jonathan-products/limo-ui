import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Alert } from "@limo-ui/react"

const en = {
  "Almost full": "Almost full",
  "You have 2 GB of storage remaining.": "You have 2 GB of storage remaining.",
}
const copy = {
  en,
  "zh-CN": { "Almost full": "即将用完", "You have 2 GB of storage remaining.": "你的存储空间还剩 2 GB。" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Alert title={t("Almost full")} tone="warning">
      {t("You have 2 GB of storage remaining.")}
    </Alert>
  )
}
