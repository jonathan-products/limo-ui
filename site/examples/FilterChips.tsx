import { Button, FilterChips, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
const en = {
  remove: "Remove",

  open: "Status: Open",
  assigned: "Assigned to me",
  updated: "Updated this week",
  active: "Active issue filters",
  restore: "Restore filters",
}
const messages = {
  en,
  "zh-CN": {
    remove: "移除",

    open: "状态：未关闭",
    assigned: "分配给我",
    updated: "本周更新",
    active: "生效的问题筛选",
    restore: "恢复筛选",
  },
} satisfies Record<LimoLocale, typeof en>
const saved = ["open", "assigned", "updated"] as const
type FilterId = (typeof saved)[number]
export default function FilterChipsExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [filters, setFilters] = useState<readonly FilterId[]>(saved)
  return filters.length ? (
    <FilterChips
      label={copy.active}
      formatRemoveLabel={(filter) => copy.remove + " " + filter.label}
      filters={filters.map((id) => ({ id, label: copy[id] }))}
      onRemove={(id) => setFilters(filters.filter((item) => item !== id))}
    />
  ) : (
    <Button variant="secondary" onClick={() => setFilters(saved)}>
      {copy.restore}
    </Button>
  )
}
