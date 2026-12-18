import { useState } from "react"
import { Button, LivePresence, Stack } from "@limo-ui/react"

export default function Example() {
  const [away, setAway] = useState(false)
  return (
    <Stack align="start" style={{ width: "100%" }}>
      <LivePresence
        people={[
          { id: "you", name: "You", status: away ? "away" : "online" },
          { id: "avery", name: "Avery Chen", status: "online" },
          { id: "mira", name: "Mira Patel", status: "offline" },
        ]}
      />
      <Button size="sm" variant="secondary" aria-pressed={away} onClick={() => setAway((value) => !value)}>
        Away
      </Button>
    </Stack>
  )
}
