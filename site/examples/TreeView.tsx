import { BookOpen, Circle, Layers3 } from "lucide-react"
import { useLimoLocale, type LimoLocale, TreeView, type TreeViewItem } from "@limo-ui/react"

const outline = [
  {
    id: "design",
    label: "Design",
    icon: <Layers3 size={16} />,
    children: [
      { id: "principles", label: "Design principles", icon: <Circle size={12} /> },
      { id: "tokens", label: "Visual tokens", icon: <Circle size={12} /> },
    ],
  },
  {
    id: "components",
    label: "Components",
    icon: <BookOpen size={16} />,
    children: [
      {
        id: "foundations",
        label: "Foundations",
        children: [
          { id: "inputs", label: "Inputs", icon: <Circle size={12} /> },
          { id: "navigation", label: "Navigation", icon: <Circle size={12} /> },
        ],
      },
      { id: "patterns", label: "Product patterns", icon: <Circle size={12} /> },
    ],
  },
  { id: "releases", label: "Releases", icon: <BookOpen size={16} /> },
] as const satisfies readonly TreeViewItem[]

const en = {
  Design: "Design",
  "Design principles": "Design principles",
  "Visual tokens": "Visual tokens",
  Components: "Components",
  Foundations: "Foundations",
  Inputs: "Inputs",
  Navigation: "Navigation",
  "Product patterns": "Product patterns",
  Releases: "Releases",
  "Library outline": "Library outline",
}
const copy = {
  en,
  "zh-CN": {
    Design: "设计",
    "Design principles": "设计原则",
    "Visual tokens": "视觉令牌",
    Components: "组件",
    Foundations: "基础",
    Inputs: "输入",
    Navigation: "导航",
    "Product patterns": "产品模式",
    Releases: "发布版本",
    "Library outline": "组件库目录",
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
    <TreeView
      label={t("Library outline")}
      items={localize(outline)}
      defaultExpandedIds={["design"]}
      defaultSelectedId="principles"
    />
  )
}
