import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Combobox } from "@limo-ui/react"

const options = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
  { value: "support", label: "Support", disabled: true },
]

const en = {
  label: "Assign to team",
  placeholder: "Find a team",
  empty: "No matching options",
  options: ["Design", "Engineering", "Research", "Support"],
}
const messages = {
  en,
  "zh-CN": {
    label: "分配给团队",
    placeholder: "查找团队",
    empty: "没有匹配的选项",
    options: ["设计", "工程", "研究", "支持"],
  },
} satisfies Record<LimoLocale, typeof en>

export default function ComboboxExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <Combobox
      label={copy.label}
      placeholder={copy.placeholder}
      emptyMessage={copy.empty}
      value={selected}
      onValueChange={setSelected}
      options={options.map((option, index) => ({ ...option, label: copy.options[index] }))}
    />
  )
}
