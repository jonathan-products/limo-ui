import { useState } from "react"
import { Button } from "@limo-ui/react"

export default function Example() {
  const [count, setCount] = useState(0)
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Button onClick={() => setCount((c) => c + 1)}>Add item{count ? " (" + count + ")" : ""}</Button>
      <Button variant="secondary" onClick={() => setCount(0)}>
        Reset
      </Button>
      <Button variant="ghost" disabled>
        Disabled
      </Button>
    </div>
  )
}
