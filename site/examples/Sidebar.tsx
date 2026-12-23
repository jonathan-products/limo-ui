import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Sidebar } from "@limo-ui/react"

const en = {
  "Library shortcuts": "Library shortcuts",
  Library: "Library",
  Components: "Components",
  Resources: "Resources",
  Documentation: "Documentation",
  Roadmap: "Roadmap",
}
const copy = {
  en,
  "zh-CN": {
    "Library shortcuts": "资料库快捷入口",
    Library: "资料库",
    Components: "组件",
    Resources: "资源",
    Documentation: "文档",
    Roadmap: "路线图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Sidebar
      label={t("Library shortcuts")}
      sections={[
        {
          id: "library",
          title: t("Library"),
          links: [{ id: "components", label: t("Components"), href: "#/components", current: true }],
        },
        {
          id: "resources",
          title: t("Resources"),
          links: [
            { id: "docs", label: t("Documentation"), href: "#/docs" },
            { id: "roadmap", label: t("Roadmap"), href: "#/roadmap" },
          ],
        },
      ]}
    />
  )
}
