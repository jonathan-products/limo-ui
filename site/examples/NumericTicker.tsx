import { useState } from "react"
import { Button, NumericTicker } from "@limo-ui/react"

export default function Example() {
  const [orders, setOrders] = useState(128)
  return <div><NumericTicker value={orders} format={(value) => value.toLocaleString() + " orders"} />{" "}
  <Button size="sm" variant="secondary" onClick={() => setOrders((count) => count + 1)}>Add order</Button></div>
}
