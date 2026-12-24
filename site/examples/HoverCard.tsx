import { HoverCard, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  documentation: "Limo UI documentation",
  docs: "Limo UI docs",
  description: "Installation, theming, and component conventions.",
}
const messages = {
  en,
  "zh-CN": {
    documentation: "Limo UI 文档",
    docs: "Limo UI 文档",
    description: "安装、主题及组件规范。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <HoverCard trigger={<a href="https://limoui.com/#/docs">{copy.documentation}</a>}>
      <strong>{copy.docs}</strong>
      <p>{copy.description}</p>
    </HoverCard>
  )
}
