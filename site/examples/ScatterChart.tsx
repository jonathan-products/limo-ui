import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ScatterChart } from "@limo-ui/react"

const en = {
  "Trial duration and purchases": "Trial duration and purchases",
  Pilot: "Pilot",
  Cedar: "Cedar",
  Pine: "Pine",
  Birch: "Birch",
}
const copy = {
  en,
  "zh-CN": {
    "Trial duration and purchases": "试用时长与购买",
    Pilot: "试点",
    Cedar: "雪松",
    Pine: "松树",
    Birch: "桦树",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <ScatterChart
      label={t("Trial duration and purchases")}
      data={[
        { id: "pilot", label: t("Pilot"), x: 3, value: 8 },
        { id: "cedar", label: t("Cedar"), x: 6, value: 13 },
        { id: "pine", label: t("Pine"), x: 9, value: 21 },
        { id: "birch", label: t("Birch"), x: 11, value: 19 },
      ]}
    />
  )
}
