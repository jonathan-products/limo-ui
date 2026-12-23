import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RangeSlider } from "@limo-ui/react"

const en = {
  "Price range": "Price range",
  "Minimum price": "Minimum price",
  "Maximum price": "Maximum price",
}
const copy = {
  en,
  "zh-CN": {
    "Price range": "价格区间",
    "Minimum price": "最低价格",
    "Maximum price": "最高价格",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <RangeSlider
      label={t("Price range")}
      lowerLabel={t("Minimum price")}
      upperLabel={t("Maximum price")}
      defaultValue={[40, 160]}
      min={0}
      max={200}
      step={5}
      minStepsBetweenValues={1}
      locale={locale === "en" ? "en-US" : "zh-CN"}
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
    />
  )
}
