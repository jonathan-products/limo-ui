import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  OrderTracking,
  Stack,
  Text,
  type OrderMilestone,
} from "@limo-ui/react"

const en = {
  placed: "Order placed",
  packed: "Packed",
  delayed: "Delivery delayed",
  delivered: "Delivered",
  dec15: "Dec 15",
  dec16: "Dec 16",
  pending: "A new arrival date is pending.",
  help: "Include ORDER-1028 when contacting support.",
  helpButton: "Get help",
  empty: "No tracking updates",
}
const copy = {
  en,
  "zh-CN": {
    placed: "已下单",
    packed: "已打包",
    delayed: "配送延迟",
    delivered: "已送达",
    dec15: "12 月 15 日",
    dec16: "12 月 16 日",
    pending: "新的到达日期尚待确认。",
    help: "联系支持时请提供 ORDER-1028。",
    helpButton: "获取帮助",
    empty: "暂无配送更新",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const milestones: OrderMilestone[] = [
  {
    id: "placed",
    title: "Order placed",
    status: "completed",
    time: { dateTime: "2026-12-15", label: "Dec 15" },
  },
  { id: "packed", title: "Packed", status: "completed", time: { dateTime: "2026-12-16", label: "Dec 16" } },
  {
    id: "delayed",
    title: "Delivery delayed",
    status: "problem",
    details: "A new arrival date is pending.",
  },
  { id: "delivered", title: "Delivered", status: "pending" },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [help, setHelp] = useState(false)
  return (
    <Stack style={{ width: "100%" }}>
      <OrderTracking
        reference="ORDER-1028"
        helpLabel={m.helpButton}
        emptyLabel={m.empty}
        milestones={milestones.map((item) => ({
          ...item,
          title: m[item.id as "placed" | "packed" | "delayed" | "delivered"],
          time: item.time ? { ...item.time, label: item.id === "placed" ? m.dec15 : m.dec16 } : undefined,
          details: item.details ? m.pending : undefined,
        }))}
        onHelp={() => setHelp(true)}
      />
      {help && (
        <Text size="sm" role="status">
          {m.help}
        </Text>
      )}
    </Stack>
  )
}
