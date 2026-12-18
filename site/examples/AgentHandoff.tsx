import { useState } from "react"
import { AgentHandoff, Button, Stack, type HandoffStatus } from "@limo-ui/react"

export default function Example() {
  const [status, setStatus] = useState<HandoffStatus>("pending")
  return (
    <Stack align="start" style={{ width: "100%" }}>
      <AgentHandoff
        from="Researcher"
        to="Editor"
        title="Check the source notes"
        details="Review the two citations and flag any duplicate sources."
        status={status}
        onDecide={(decision) => setStatus(decision === "accept" ? "accepted" : "declined")}
      />
      {status !== "pending" && (
        <Button size="sm" variant="secondary" onClick={() => setStatus("pending")}>
          Reset sample
        </Button>
      )}
    </Stack>
  )
}
