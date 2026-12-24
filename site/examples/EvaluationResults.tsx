import { EvaluationResults, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  search: "Workspace search",
  citations: "Citation completeness",
  missing: "One of three claims was missing a citation.",
  latency: "Latency",
  samples: "Samples were imported without timestamps.",
}
const messages = {
  en,
  "zh-CN": {
    search: "工作区搜索",
    citations: "引用完整性",
    missing: "三项声明中有一项缺少引用。",
    latency: "延迟",
    samples: "导入的样本不包含时间戳。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <EvaluationResults
      results={[
        { id: "lookup", label: copy.search, status: "passed" },
        {
          id: "evidence",
          label: copy.citations,
          status: "failed",
          detail: copy.missing,
        },
        {
          id: "latency",
          label: copy.latency,
          status: "skipped",
          detail: copy.samples,
        },
      ]}
    />
  )
}
