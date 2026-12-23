import { useLimoLocale, type LimoLocale, Link, Text } from "@limo-ui/react"

const en = {
  before: "See how the component index is organized in",
  link: "the documentation",
  after: ".",
}
const copy = {
  en,
  "zh-CN": {
    before: "在",
    link: "文档",
    after: "中了解组件索引的组织方式。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <Text>
      {m.before} <Link href="#/docs">{m.link}</Link>
      {m.after}
    </Text>
  )
}
