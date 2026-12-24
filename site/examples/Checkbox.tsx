import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Checkbox } from "@limo-ui/react"

const en = { "Include comments": "Include comments", "Include version history": "Include version history" }
const copy = {
  en,
  "zh-CN": { "Include comments": "包含评论", "Include version history": "包含版本历史" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Checkbox label={t("Include comments")} defaultChecked />
      <Checkbox label={t("Include version history")} />
    </div>
  )
}
