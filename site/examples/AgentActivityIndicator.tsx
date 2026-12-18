import { useState } from "react"
import { AgentActivityIndicator, Button, Stack } from "@limo-ui/react"

export default function Example() {
  const [running, setRunning] = useState(true)
  return (
    <Stack gap={2} align="start">
      <AgentActivityIndicator
        status={running ? "running" : "waiting"}
        label={running ? "Comparing references" : "Waiting for review"}
      />
      <Button size="sm" variant="secondary" onClick={() => setRunning((previous) => !previous)}>
        {running ? "Pause" : "Resume"}
      </Button>
    </Stack>
  )
}
