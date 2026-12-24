import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RadioGroup } from "@limo-ui/react"

const en = {
  Visibility: "Visibility",
  Private: "Private",
  "Team only": "Team only",
  Public: "Public",
}
const copy = {
  en,
  "zh-CN": {
    Visibility: "可见范围",
    Private: "私有",
    "Team only": "仅团队",
    Public: "公开",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <RadioGroup
      aria-label={t("Visibility")}
      defaultValue="Private"
      options={(["Private", "Team only", "Public"] as const).map((value) => ({ label: t(value), value }))}
    />
  )
}
