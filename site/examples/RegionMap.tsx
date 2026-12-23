import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { RegionMap } from "@limo-ui/react"

const en = {
  "Select a district": "Select a district",
  "Deliveries by district": "Deliveries by district",
  Cliffside: "Cliffside",
  Harbor: "Harbor",
}
const copy = {
  en,
  "zh-CN": {
    "Select a district": "选择一个区域",
    "Deliveries by district": "按区域配送量",
    Cliffside: "悬崖区",
    Harbor: "港口区",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [selectedValue, setSelectedValue] = useState<number>()
  return (
    <div>
      <RegionMap
        label={t("Deliveries by district")}
        viewBox="0 0 150 104"
        regions={[
          { id: "cliffside", label: t("Cliffside"), value: 33, path: "M20 14L85 8L96 46L58 94L17 70Z" },
          { id: "harbor", label: t("Harbor"), value: 71, path: "M85 8L135 22L141 75L58 94L96 46Z" },
        ]}
        onSelect={(region) => setSelectedValue(region.value)}
      />
      <p role="status">
        {selectedValue === undefined
          ? t("Select a district")
          : t(selectedValue === 33 ? "Cliffside" : "Harbor") + ": " + selectedValue}
      </p>
    </div>
  )
}
