import { useState } from "react"
import { AgentSteering, type SteeringRequest } from "@limo-ui/react"

export default function Example() {
  const [steering, setSteering] = useState<SteeringRequest>()
  return (
    <AgentSteering
      onSubmit={setSteering}
      lastDirection={
        steering
          ? `${steering.direction} (${steering.timing === "now" ? "immediate" : "next checkpoint"})`
          : undefined
      }
    />
  )
}
