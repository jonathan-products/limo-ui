import { useState } from "react"
import { Button, UsageBudget } from "@limo-ui/react"

export default function Example() {
  const [used, setUsed] = useState(75)
  return (
    <div>
      <UsageBudget label="Daily requests" used={used} limit={100} />
      <Button size="sm" variant="secondary" onClick={() => setUsed((total) => total + 10)}>
        Add 10 requests
      </Button>
    </div>
  )
}
