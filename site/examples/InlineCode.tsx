import { useLimoLocale, type LimoLocale, InlineCode } from "@limo-ui/react"

const en = {
  prefix: "Start the playground with",
  suffix: ".",
}
const copy = {
  en,
  "zh-CN": {
    prefix: "使用",
    suffix: " 启动试验场。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <p>
      {m.prefix} <InlineCode>npm run dev</InlineCode>
      {m.suffix}
    </p>
  )
}
