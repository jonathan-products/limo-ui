import { useState } from "react"
import { Button, NumericTicker } from "@limo-ui/react"

export default function Example() {
  const [orders, setOrders] = useState(128)
  return (
    <div>
      <NumericTicker
        value={orders}
        format={(value) => value.toLocaleString() + " orders"}
        aria-live="polite"
        aria-atomic="true"
      />{" "}
      <Button size="sm" variant="secondary" onClick={() => setOrders((count) => count + 1)}>
        Add order
      </Button>{" "}
      <Button
        size="sm"
        variant="secondary"
        disabled={orders === 0}
        onClick={() => setOrders((count) => Math.max(0, count - 1))}
      >
        Remove order
      </Button>
    </div>
  )
}
