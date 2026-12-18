import { useState } from "react"
import { PricingTable, Stack, Text, type BillingInterval } from "@limo-ui/react"

const plans = [
  {
    id: "solo",
    name: "Solo",
    price: { monthly: "$9", yearly: "$90" },
    features: ["One seat", "Personal library"],
  },
  {
    id: "team",
    name: "Team",
    price: { monthly: "$24", yearly: "$240" },
    features: ["Up to 5 seats", "Shared library"],
  },
]

export default function Example() {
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
          Review {plans.find(({ id }) => id === selection.id)?.name} billed {selection.interval}.
        </Text>
      )}
    </Stack>
  )
}
