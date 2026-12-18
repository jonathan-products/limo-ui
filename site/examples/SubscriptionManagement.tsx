import { useState } from "react"
import { SubscriptionManagement } from "@limo-ui/react"

export default function Example() {
  const [ending, setEnding] = useState(false)
  return (
    <SubscriptionManagement
      planName="Team"
      status={ending ? "ending" : "active"}
      price="$24 per month"
      nextDate={{ dateTime: "2026-12-31", label: "Dec 31", reason: ending ? "Access ends" : "Renews" }}
      actions={
        ending
          ? [
              {
                id: "resume",
                label: "Keep subscription",
                confirmTitle: "Keep the Team plan?",
                details: "Your plan will renew on Dec 31.",
              },
            ]
          : [
              {
                id: "cancel",
                label: "Cancel subscription",
                confirmTitle: "Cancel the Team plan?",
                details: "Access continues through Dec 31. This sample updates only your preview.",
                danger: true,
              },
            ]
      }
      onAction={(id) => setEnding(id === "cancel")}
    />
  )
}
