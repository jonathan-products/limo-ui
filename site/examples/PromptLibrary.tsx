import { useState } from "react"
import { useLimoLocale, type LimoLocale, PromptLibrary } from "@limo-ui/react"

const en = {
  summary: "Meeting summary",
  planning: "Planning",
  summaryPrompt: "Summarize decisions, unresolved topics and action owners.",
  report: "Weekly report",
  reporting: "Reporting",
  reportPrompt: "List progress, risks and priorities for the coming week.",
  review: "Design review",
  design: "Design",
  reviewPrompt: "Review this proposal for hierarchy, labeling and keyboard access.",
  selected: "{title} selected.",
}
const copy = {
  en,
  "zh-CN": {
    summary: "会议摘要",
    planning: "计划",
    summaryPrompt: "总结已作出的决定、尚未解决的问题和行动负责人。",
    report: "周报",
    reporting: "报告",
    reportPrompt: "列出进展、风险和下周优先事项。",
    review: "设计审查",
    design: "设计",
    reviewPrompt: "审查此方案的信息层级、标签和键盘操作。",
    selected: "已选择「{title}」。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const prompts = [
    {
      id: "summary",
      title: m.summary,
      category: m.planning,
      prompt: m.summaryPrompt,
    },
    {
      id: "report",
      title: m.report,
      category: m.reporting,
      prompt: m.reportPrompt,
    },
    {
      id: "review",
      title: m.review,
      category: m.design,
      prompt: m.reviewPrompt,
    },
  ]
  const [chosen, setChosen] = useState("")
  const selected = prompts.find((item) => item.id === chosen)?.title
  return (
    <div className="limo-prompt-stack">
      <PromptLibrary prompts={prompts} onUse={(_, id) => setChosen(id)} />
      {selected && <div role="status">{m.selected.replace("{title}", selected)}</div>}
    </div>
  )
}
