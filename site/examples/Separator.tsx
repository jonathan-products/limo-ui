import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Separator } from "@limo-ui/react"

const en = { "Personal workspace": "Personal workspace", "Shared spaces": "Shared spaces" }
const copy = {
  en,
  "zh-CN": { "Personal workspace": "个人工作区", "Shared spaces": "共享空间" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <span>{t("Personal workspace")}</span>
      <Separator />
      <span>{t("Shared spaces")}</span>
    </div>
  )
}
