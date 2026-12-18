import { useState } from "react"
import { CheckoutSummary, Stack, Text } from "@limo-ui/react"

export default function Example() {
  const [reviewed, setReviewed] = useState(false)
  return (
    <Stack style={{ width: "100%" }}>
      <CheckoutSummary
        items={[{ id: "team", label: "Team plan", amount: 48, quantity: 2 }]}
        adjustments={[{ id: "credit", label: "Credit", amount: -8 }]}
        currency="USD"
        total={40}
        continueLabel="Review order"
        onContinue={() => setReviewed(true)}
      />
      {reviewed && (
        <Text role="status" size="sm">
          Sample order reviewed.
        </Text>
      )}
    </Stack>
  )
}
