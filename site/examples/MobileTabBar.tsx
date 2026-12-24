import { BookOpen, Layers3, Map } from "lucide-react"
import { useLimoLocale, type LimoLocale, MobileTabBar } from "@limo-ui/react"

const en = {
  sections: "Library sections",
  components: "Components",
  docs: "Docs",
  roadmap: "Roadmap",
}
const copy = {
  en,
  "zh-CN": {
    sections: "组件库板块",
    components: "组件",
    docs: "文档",
    roadmap: "路线图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <MobileTabBar
      label={m.sections}
      items={[
        {
          id: "components",
          label: m.components,
          href: "#/components",
          icon: <Layers3 size={18} />,
          current: true,
        },
        { id: "docs", label: m.docs, href: "#/docs", icon: <BookOpen size={18} /> },
        { id: "roadmap", label: m.roadmap, href: "#/roadmap", icon: <Map size={18} /> },
      ]}
    />
  )
}
