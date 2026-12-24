import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, NumericTicker } from "@limo-ui/react"

const en = {
  orders: "{count} orders",
  add: "Add order",
  remove: "Remove order",
}
const copy = {
  en,
  "zh-CN": {
    orders: "{count} 笔订单",
    add: "添加订单",
    remove: "移除订单",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [orders, setOrders] = useState(128)
  return (
    <div>
      <NumericTicker
        value={orders}
        format={(value) => m.orders.replace("{count}", value.toLocaleString(locale))}
        aria-live="polite"
        aria-atomic="true"
      />{" "}
      <Button size="sm" variant="secondary" onClick={() => setOrders((count) => count + 1)}>
        {m.add}
      </Button>{" "}
      <Button
        size="sm"
        variant="secondary"
        disabled={orders === 0}
        onClick={() => setOrders((count) => Math.max(0, count - 1))}
      >
        {m.remove}
      </Button>
    </div>
  )
}
