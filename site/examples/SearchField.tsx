import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Field, SearchField } from "@limo-ui/react"

const en = {
  Accessibility: "Accessibility",
  "Color tokens": "Color tokens",
  "Keyboard navigation": "Keyboard navigation",
  Layouts: "Layouts",
  "Filter topics": "Filter topics",
  "e.g. color": "e.g. color",
  "No topics match.": "No topics match.",
  "Clear search": "Clear search",
}
const copy = {
  en,
  "zh-CN": {
    Accessibility: "无障碍",
    "Color tokens": "颜色令牌",
    "Keyboard navigation": "键盘导航",
    Layouts: "布局",
    "Filter topics": "筛选主题",
    "e.g. color": "例如：颜色",
    "No topics match.": "没有匹配的主题。",
    "Clear search": "清除搜索",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const topics = ["Accessibility", "Color tokens", "Keyboard navigation", "Layouts"] as const

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [query, setQuery] = useState("")
  const matches = topics.filter((topic) =>
    [topic, t(topic)].some((text) => text.toLowerCase().includes(query.trim().toLowerCase())),
  )
  return (
    <div className="limo-form">
      <Field label={t("Filter topics")}>
        <SearchField
          clearLabel={t("Clear search")}
          value={query}
          onValueChange={setQuery}
          placeholder={t("e.g. color")}
        />
      </Field>
      <div role="status">
        {matches.length ? matches.map(t).join(locale === "zh-CN" ? "、" : ", ") : t("No topics match.")}
      </div>
    </div>
  )
}
