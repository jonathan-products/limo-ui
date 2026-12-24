import { CostBreakdown, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  input: "Input",
  output: "Output",
  credit: "Cache credit",
}
const messages = {
  en,
  "zh-CN": {
    input: "输入",
    output: "输出",
    credit: "缓存抵扣",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <CostBreakdown
      costs={[
        { id: "in", label: copy.input, amount: 0.26 },
        { id: "out", label: copy.output, amount: 0.74 },
        { id: "cache", label: copy.credit, amount: -0.18 },
      ]}
    />
  )
}
