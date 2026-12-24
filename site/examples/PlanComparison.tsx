import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { PlanComparison } from "@limo-ui/react"

const en = {
  Solo: "Solo",
  Team: "Team",
  Studio: "Studio",
  Seats: "Seats",
  "Shared library": "Shared library",
  "Review history": "Review history",
  "30 days": "30 days",
  "1 year": "1 year",
  Unlimited: "Unlimited",
  "Compare plans": "Compare plans",
}
const copy = {
  en,
  "zh-CN": {
    Solo: "个人",
    Team: "团队",
    Studio: "工作室",
    Seats: "席位",
    "Shared library": "共享资料库",
    "Review history": "评审历史",
    "30 days": "30 天",
    "1 year": "1 年",
    Unlimited: "不限",
    "Compare plans": "对比方案",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const plans = [
    { id: "solo", name: t("Solo") },
    { id: "team", name: t("Team") },
    { id: "studio", name: t("Studio") },
  ]
  const features = [
    { id: "seats", label: t("Seats"), values: { solo: 1, team: 5, studio: 20 } },
    { id: "shared", label: t("Shared library"), values: { solo: false, team: true, studio: true } },
    {
      id: "review",
      label: t("Review history"),
      values: { solo: t("30 days"), team: t("1 year"), studio: t("Unlimited") },
    },
  ]
  return <PlanComparison label={t("Compare plans")} plans={plans} features={features} />
}
