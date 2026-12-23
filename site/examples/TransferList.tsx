import { useLimoLocale, type LimoLocale, TransferList } from "@limo-ui/react"

const artifacts = [
  { value: "logs", label: "Build logs" },
  { value: "preview", label: "Preview reports" },
  { value: "accessibility", label: "Accessibility findings" },
  { value: "design", label: "Design review and implementation notes" },
  { value: "releases", label: "Release notes" },
  { value: "security", label: "Security policy", disabled: true },
]

const en = {
  "Build logs": "Build logs",
  "Preview reports": "Preview reports",
  "Accessibility findings": "Accessibility findings",
  "Design review and implementation notes": "Design review and implementation notes",
  "Release notes": "Release notes",
  "Security policy": "Security policy",
  "Review artifacts": "Review artifacts",
  Available: "Available",
  Included: "Included",
  "Search available": "Search available",
  "Search included": "Search included",
  "Include selected": "Include selected",
  "Remove selected": "Remove selected",
  "No available items": "No available items",
  "No included items": "No included items",
  "No matches": "No matches",
}
const copy = {
  en,
  "zh-CN": {
    "Build logs": "构建日志",
    "Preview reports": "预览报告",
    "Accessibility findings": "无障碍发现",
    "Design review and implementation notes": "设计审查与实现笔记",
    "Release notes": "发布说明",
    "Security policy": "安全策略",
    "Review artifacts": "审查产物",
    Available: "可选项",
    Included: "已包含",
    "Search available": "搜索可选项",
    "Search included": "搜索已包含项",
    "Include selected": "添加所选",
    "Remove selected": "移除所选",
    "No available items": "没有可选项",
    "No included items": "没有已包含项",
    "No matches": "没有匹配项",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <TransferList
      label={t("Review artifacts")}
      options={artifacts.map((option) => ({ ...option, label: t(option.label as keyof typeof en) }))}
      messages={{
        available: t("Available"),
        included: t("Included"),
        searchAvailable: t("Search available"),
        searchIncluded: t("Search included"),
        include: t("Include selected"),
        remove: t("Remove selected"),
        emptyAvailable: t("No available items"),
        emptyIncluded: t("No included items"),
        noMatches: t("No matches"),
      }}
      defaultValue={["releases"]}
    />
  )
}
