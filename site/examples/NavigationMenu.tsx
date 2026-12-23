import { useLimoLocale, type LimoLocale, NavigationMenu } from "@limo-ui/react"

const en = {
  sections: "Library sections",
  playground: "Playground",
  library: "Library",
  components: "Components",
  documentation: "Documentation",
}
const copy = {
  en,
  "zh-CN": {
    sections: "组件库板块",
    playground: "试验场",
    library: "组件库",
    components: "组件",
    documentation: "文档",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <NavigationMenu
      label={m.sections}
      items={[
        { id: "playground", label: m.playground, href: "#/" },
        {
          id: "library",
          label: m.library,
          links: [
            { label: m.components, href: "#/components" },
            { label: m.documentation, href: "#/docs" },
          ],
        },
      ]}
    />
  )
}
