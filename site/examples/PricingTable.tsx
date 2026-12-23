import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { PricingTable, Stack, Text, type BillingInterval } from "@limo-ui/react"

const en = {
  Solo: "Solo",
  Team: "Team",
  "One seat": "One seat",
  "Personal library": "Personal library",
  "Up to 5 seats": "Up to 5 seats",
  "Shared library": "Shared library",
  Review: "Review",
  billed: "billed",
  monthly: "monthly",
  yearly: "yearly",
}
const copy = {
  en,
  "zh-CN": {
    Solo: "个人",
    Team: "团队",
    "One seat": "单个席位",
    "Personal library": "个人资料库",
    "Up to 5 seats": "最多 5 个席位",
    "Shared library": "共享资料库",
    Review: "查看",
    billed: "计费方式：",
    monthly: "每月",
    yearly: "每年",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const plans = [
    {
      id: "solo",
      name: t("Solo"),
      price: { monthly: "$9", yearly: "$90" },
      features: [t("One seat"), t("Personal library")],
    },
    {
      id: "team",
      name: t("Team"),
      price: { monthly: "$24", yearly: "$240" },
      features: [t("Up to 5 seats"), t("Shared library")],
    },
  ]
  const [selection, setSelection] = useState<{ id: string; interval: BillingInterval }>()
  return (
    <Stack style={{ width: "100%" }}>
      <PricingTable
        plans={plans}
        currentPlanId="solo"
        onChoose={(id, interval) => setSelection({ id, interval })}
      />
      {selection && (
        <Text size="sm" role="status">
          {locale === "en" ? (
            <>
              Review {plans.find(({ id }) => id === selection.id)?.name} billed {selection.interval}.
            </>
          ) : (
            <>
              {t("Review")} {plans.find(({ id }) => id === selection.id)?.name} · {t("billed")}
              {t(selection.interval)}
            </>
          )}
        </Text>
      )}
    </Stack>
  )
}
