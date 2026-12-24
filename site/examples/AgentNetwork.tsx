import {
  useLimoLocale,
  type LimoLocale,
  AgentNetwork,
  type AgentHandoff,
  type AgentNetworkAgent,
} from "@limo-ui/react"

const agents: readonly AgentNetworkAgent[] = [
  { id: "evidence", name: "Evidence review", status: "complete", details: "Triaged four interview notes." },
  { id: "lead", name: "Release lead", status: "running", details: "Preparing the weekly release brief." },
  {
    id: "accessibility",
    name: "Accessibility and keyboard navigation review",
    status: "waiting",
    details: "Waiting on the corrected preview.",
  },
]

const handoffs: readonly AgentHandoff[] = [
  {
    id: "research",
    from: "lead",
    to: "evidence",
    label: "Review interview notes",
    at: "14:00",
    details: "Confirm the reports describe the same issue.",
  },
  { id: "audit", from: "lead", to: "accessibility", label: "Check keyboard navigation", at: "14:02" },
  { id: "share", from: "evidence", to: "accessibility", label: "Send evidence summary", at: "14:07" },
]

const en = {
  "Evidence review": "Evidence review",
  "Triaged four interview notes.": "Triaged four interview notes.",
  "Release lead": "Release lead",
  "Preparing the weekly release brief.": "Preparing the weekly release brief.",
  "Accessibility and keyboard navigation review": "Accessibility and keyboard navigation review",
  "Waiting on the corrected preview.": "Waiting on the corrected preview.",
  "Review interview notes": "Review interview notes",
  "Confirm the reports describe the same issue.": "Confirm the reports describe the same issue.",
  "Check keyboard navigation": "Check keyboard navigation",
  "Send evidence summary": "Send evidence summary",
  "Release readiness agents": "Release readiness agents",
}
const copy = {
  en,
  "zh-CN": {
    "Evidence review": "证据审查",
    "Triaged four interview notes.": "已整理四份访谈笔记。",
    "Release lead": "发布负责人",
    "Preparing the weekly release brief.": "正在准备每周发布简报。",
    "Accessibility and keyboard navigation review": "无障碍与键盘导航审查",
    "Waiting on the corrected preview.": "等待修正后的预览。",
    "Review interview notes": "审查访谈笔记",
    "Confirm the reports describe the same issue.": "确认报告描述的是同一问题。",
    "Check keyboard navigation": "检查键盘导航",
    "Send evidence summary": "发送证据摘要",
    "Release readiness agents": "发布就绪智能体",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const localize = (value: string) =>
    Object.hasOwn(messages, value) ? messages[value as keyof typeof en] : value
  return (
    <AgentNetwork
      title={messages["Release readiness agents"]}
      agents={agents.map((agent) => ({
        ...agent,
        name: localize(agent.name),
        details: typeof agent.details === "string" ? localize(agent.details) : agent.details,
      }))}
      handoffs={handoffs.map((handoff) => ({
        ...handoff,
        label: localize(handoff.label),
        details: typeof handoff.details === "string" ? localize(handoff.details) : handoff.details,
      }))}
    />
  )
}
