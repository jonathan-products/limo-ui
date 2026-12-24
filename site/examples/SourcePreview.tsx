import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SourcePreview } from "@limo-ui/react"

const en = {
  title: "Run Trace reference",
  excerpt: "Inspect nested spans and compare when each step began, how long it took and its outcome.",
}
const copy = {
  en,
  "zh-CN": {
    title: "运行追踪参考",
    excerpt: "查看嵌套跨度，对比每个步骤的开始时间、耗时与结果。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const source = {
  id: "trace",
  title: "Run Trace reference",
  publisher: "Limo UI",
  url: "#/components/RunTrace",
  excerpt: "Inspect nested spans and compare when each step began, how long it took and its outcome.",
}

export default function SourcePreviewExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  return <SourcePreview source={{ ...source, title: text.title, excerpt: text.excerpt }} />
}
