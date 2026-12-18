import { useState } from "react"
import { CommandPalette, Button } from "@limo-ui/react"

export default function Example() {
  const [destination, setDestination] = useState("Inbox")
  return (
    <CommandPalette
      title="Navigate"
      trigger={<Button variant="secondary">Go to {destination}…</Button>}
      onSelect={setDestination}
      items={["Inbox", "Projects", "Settings"].map((label) => ({ id: label, label, group: "Workspace" }))}
    />
  )
}
