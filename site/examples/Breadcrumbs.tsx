import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Breadcrumbs } from "@limo-ui/react"

const en = { components: "Components", page: "Breadcrumbs" }
const messages = { en, "zh-CN": { components: "组件", page: "面包屑导航" } } satisfies Record<
  LimoLocale,
  typeof en
>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Breadcrumbs
      label={copy.page}
      items={[
        { label: "Limo UI", href: "#/" },
        { label: copy.components, href: "#/components" },
        { label: copy.page },
      ]}
    />
  )
}
