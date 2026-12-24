import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Select } from "@limo-ui/react"

const en = { Language: "Language", English: "English", French: "French", Spanish: "Spanish" }
const copy = {
  en,
  "zh-CN": { Language: "语言", English: "英语", French: "法语", Spanish: "西班牙语" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Select
      aria-label={t("Language")}
      defaultValue="English"
      options={["English", "French", "Spanish"].map((label) => ({
        value: label,
        label: t(label as "English" | "French" | "Spanish"),
      }))}
    />
  )
}
