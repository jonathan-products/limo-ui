import { useLimoLocale, type LimoLocale, TreeSelect, type TreeViewItem } from "@limo-ui/react"

const folders = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "patterns", label: "Interaction patterns" },
      {
        id: "research",
        label: "Research",
        children: [{ id: "interviews", label: "Customer interview summaries and observations" }],
      },
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    children: [
      { id: "reports", label: "Build reports" },
      { id: "release", label: "Release notes" },
    ],
  },
] as const satisfies readonly TreeViewItem[]

const en = {
  Design: "Design",
  "Interaction patterns": "Interaction patterns",
  Research: "Research",
  "Customer interview summaries and observations": "Customer interview summaries and observations",
  Engineering: "Engineering",
  "Build reports": "Build reports",
  "Release notes": "Release notes",
  "Destination folder": "Destination folder",
  "Choose an item": "Choose an item",
  "Search items": "Search items",
  "No items to choose": "No items to choose",
  "No matching items": "No matching items",
}
const copy = {
  en,
  "zh-CN": {
    Design: "设计",
    "Interaction patterns": "交互模式",
    Research: "研究",
    "Customer interview summaries and observations": "客户访谈摘要与观察",
    Engineering: "工程",
    "Build reports": "构建报告",
    "Release notes": "发布说明",
    "Destination folder": "目标文件夹",
    "Choose an item": "选择项目",
    "Search items": "搜索项目",
    "No items to choose": "没有可选项目",
    "No matching items": "没有匹配项目",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  function localize(items: readonly TreeViewItem[]): TreeViewItem[] {
    return items.map((item) => ({
      ...item,
      label: t(item.label as keyof typeof en),
      children: item.children && localize(item.children),
    }))
  }
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <TreeSelect
        label={t("Destination folder")}
        items={localize(folders)}
        messages={{
          placeholder: t("Choose an item"),
          searchLabel: t("Search items"),
          noItems: t("No items to choose"),
          noResults: t("No matching items"),
        }}
      />
    </div>
  )
}
