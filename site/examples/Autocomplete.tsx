import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Autocomplete } from "@limo-ui/react"

const en = {
  label: "Search documentation",
  placeholder: "Try motion",
  empty: "No matching suggestions",
  options: ["Accessibility", "Design tokens", "Motion presets", "Theme configuration"],
}
const messages = {
  en,
  "zh-CN": {
    label: "搜索文档",
    placeholder: "试试输入“动效”",
    empty: "暂无匹配建议",
    options: ["无障碍", "设计令牌", "动效预设", "主题配置"],
  },
} satisfies Record<LimoLocale, typeof en>

export default function AutocompleteExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Autocomplete
      label={copy.label}
      placeholder={copy.placeholder}
      emptyMessage={copy.empty}
      options={copy.options}
    />
  )
}
