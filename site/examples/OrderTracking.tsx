import { useState } from "react"
import { OrderTracking, Stack, Text, type OrderMilestone } from "@limo-ui/react"

const milestones: OrderMilestone[] = [
  {
    id: "placed",
    title: "Order placed",
    status: "completed",
    time: { dateTime: "2026-12-15", label: "Dec 15" },
  },
  { id: "packed", title: "Packed", status: "completed", time: { dateTime: "2026-12-16", label: "Dec 16" } },
  {
    id: "delayed",
    title: "Delivery delayed",
    status: "problem",
    details: "A new arrival date is pending.",
  },
  { id: "delivered", title: "Delivered", status: "pending" },
]

export default function Example() {
  const [help, setHelp] = useState(false)
  return (
    <Stack style={{ width: "100%" }}>
      <OrderTracking reference="ORDER-1028" milestones={milestones} onHelp={() => setHelp(true)} />
      {help && (
        <Text size="sm" role="status">
          Include ORDER-1028 when contacting support.
        </Text>
      )}
    </Stack>
  )
}
