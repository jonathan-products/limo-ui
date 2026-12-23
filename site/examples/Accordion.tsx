import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Accordion } from "@limo-ui/react"

const en = {
  license: "Can I use this commercially?",
  answer: "Yes. The component code is MIT licensed.",
  tokens: "Can I change the colors?",
  colors: "Override the Limo CSS variables to match your palette.",
}
const messages = {
  en,
  "zh-CN": {
    license: "可以用于商业项目吗？",
    answer: "可以，组件代码采用 MIT 许可证。",
    tokens: "可以修改颜色吗？",
    colors: "覆盖 Limo 的 CSS 变量，以匹配你的配色方案。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Accordion
      items={[
        {
          value: "license",
          label: copy.license,
          content: copy.answer,
        },
        {
          value: "tokens",
          label: copy.tokens,
          content: copy.colors,
        },
      ]}
    />
  )
}
