import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ProfileSettings } from "@limo-ui/react"

const en = {
  "Product designer.": "Product designer.",
}
const copy = {
  en,
  "zh-CN": {
    "Product designer.": "产品设计师。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <ProfileSettings
      defaultValues={{ name: "Mila Chen", email: "mila@example.com", bio: t("Product designer.") }}
      onSave={() => true}
    />
  )
}
