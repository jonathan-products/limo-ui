import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Switch } from "@limo-ui/react"

const en = { "Push notifications": "Push notifications", "Weekly summary": "Weekly summary" }
const copy = {
  en,
  "zh-CN": { "Push notifications": "推送通知", "Weekly summary": "每周摘要" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Switch label={t("Push notifications")} defaultChecked />
      <Switch label={t("Weekly summary")} />
    </div>
  )
}
