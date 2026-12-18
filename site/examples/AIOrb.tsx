import { useState } from "react"
import { AIOrb, Button } from "@limo-ui/react"

export default function Example() {
  const [active, setActive] = useState(false)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <AIOrb active={active} size={76} />
      <Button variant="secondary" size="sm" onClick={() => setActive(!active)}>
        {active ? "Pause" : "Animate"}
      </Button>
    </div>
  )
}
