import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Textarea } from "@limo-ui/react"

const en = { "Project notes": "Project notes", "Add project notes…": "Add project notes…" }
const copy = {
  en,
  "zh-CN": { "Project notes": "项目备注", "Add project notes…": "添加项目备注…" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Textarea
      aria-label={t("Project notes")}
      rows={3}
      maxLength={500}
      placeholder={t("Add project notes…")}
    />
  )
}
