import { useState } from "react"
import { useLimoLocale, type LimoLocale, MultiSelect } from "@limo-ui/react"

const en = {
  label: "Topics",
  placeholder: "Find a topic",
  design: "Design",
  accessibility: "Accessibility",
  motion: "Motion",
  performance: "Performance",
  testing: "Testing",
  empty: "No matching options",
  remove: "Remove {name}",
}
const copy = {
  en,
  "zh-CN": {
    label: "主题",
    placeholder: "查找主题",
    design: "设计",
    accessibility: "无障碍",
    motion: "动效",
    performance: "性能",
    testing: "测试",
    empty: "没有匹配选项",
    remove: "移除 {name}",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const options = [
  { value: "design", label: "Design" },
  { value: "accessibility", label: "Accessibility" },
  { value: "motion", label: "Motion" },
  { value: "performance", label: "Performance" },
  { value: "testing", label: "Testing" },
]

export default function MultiSelectExample() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [value, setValue] = useState<string[]>(["motion"])
  return (
    <MultiSelect
      label={m.label}
      options={options.map((option) => ({
        ...option,
        label: m[option.value as "design" | "accessibility" | "motion" | "performance" | "testing"],
      }))}
      value={value}
      onValueChange={setValue}
      emptyMessage={m.empty}
      removeLabel={(option) => m.remove.replace("{name}", option.label)}
      placeholder={m.placeholder}
    />
  )
}
