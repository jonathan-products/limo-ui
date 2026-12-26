import { useState } from "react"
import { DropdownMenu, Button, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { CalendarDays, ArrowDownAZ, Flag, ChevronDown } from "lucide-react"
const en = { sort: "Sort by", date: "date", name: "name", priority: "priority" }
const messages = {
  en,
  "zh-CN": { sort: "排序方式：", date: "日期", name: "名称", priority: "优先级" },
} satisfies Record<LimoLocale, typeof en>
type Order = "date" | "name" | "priority"
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [order, setOrder] = useState<Order>("date")
  const icons = { date: CalendarDays, name: ArrowDownAZ, priority: Flag }
  return (
    <DropdownMenu
      presentation="responsive"
      selectedId={order}
      sheetTitle={locale === "zh-CN" ? "排序方式" : copy.sort}
      trigger={
        <Button variant="secondary">
          {copy.sort} {copy[order]}
          <ChevronDown className="limo-menu-chevron" size={15} aria-hidden="true" />
        </Button>
      }
      items={(["date", "name", "priority"] as const).map((id) => {
        const Icon = icons[id]
        return { id, label: copy[id], icon: <Icon aria-hidden /> }
      })}
      onSelect={(id) => setOrder(id as Order)}
    />
  )
}
