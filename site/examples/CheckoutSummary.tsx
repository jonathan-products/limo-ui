import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { CheckoutSummary, Stack, Text } from "@limo-ui/react"

const en = {
  plan: "Team plan",
  credit: "Credit",
  review: "Review order",
  reviewed: "Sample order reviewed.",
}
const messages = {
  en,
  "zh-CN": { plan: "团队套餐", credit: "抵扣额", review: "核对订单", reviewed: "示例订单已核对。" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [reviewed, setReviewed] = useState(false)
  return (
    <Stack style={{ width: "100%" }}>
      <CheckoutSummary
        items={[{ id: "team", label: copy.plan, amount: 48, quantity: 2 }]}
        adjustments={[{ id: "credit", label: copy.credit, amount: -8 }]}
        currency="USD"
        total={40}
        continueLabel={copy.review}
        locale={locale === "zh-CN" ? "zh-CN" : "en-US"}
        onContinue={() => setReviewed(true)}
      />
      {reviewed && (
        <Text role="status" size="sm">
          {copy.reviewed}
        </Text>
      )}
    </Stack>
  )
}
