import { useLimoLocale, type LimoLocale, Link, PageHeader } from "@limo-ui/react"

const en = {
  title: "Documentation",
  description: "Installation, theming and examples.",
  read: "Read docs",
}
const copy = {
  en,
  "zh-CN": {
    title: "文档",
    description: "安装、主题配置与示例。",
    read: "阅读文档",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <PageHeader
      title={m.title}
      headingLevel={3}
      description={m.description}
      actions={<Link href="#/docs">{m.read}</Link>}
    />
  )
}
