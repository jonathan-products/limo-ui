import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Segmented } from "@limo-ui/react"

const en = {
  "Reading density": "Reading density",
  Compact: "Compact",
  Automatic: "Automatic",
  "Comfortable reading": "Comfortable reading",
  Spacious: "Spacious",
}
const copy = {
  en,
  "zh-CN": {
    "Reading density": "阅读密度",
    Compact: "紧凑",
    Automatic: "自动",
    "Comfortable reading": "舒适阅读",
    Spacious: "宽松",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const options = [
    { value: "compact", label: t("Compact") },
    { value: "automatic", label: t("Automatic"), disabled: true },
    { value: "comfortable", label: t("Comfortable reading") },
    { value: "spacious", label: t("Spacious") },
  ]
  return <Segmented aria-label={t("Reading density")} options={options} defaultValue="compact" />
}
