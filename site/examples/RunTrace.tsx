import { useLimoLocale, type LimoLocale, RunTrace, type TraceSpan } from "@limo-ui/react"

const spans: readonly TraceSpan[] = [
  {
    id: "review",
    name: "Review release",
    startMs: 0,
    durationMs: 6280,
    status: "complete",
    details: "Collected readiness checks for Harbour’s next release.",
  },
  {
    id: "notes",
    parentId: "review",
    name: "Load release notes",
    startMs: 410,
    durationMs: 970,
    status: "complete",
    details: "Loaded four changes from the prepared release notes.",
  },
  {
    id: "checks",
    parentId: "review",
    name: "Verify assets",
    startMs: 1680,
    durationMs: 2900,
    status: "error",
    details: "The approval image needs an updated caption.",
  },
  {
    id: "found",
    parentId: "checks",
    name: "Flag missing caption",
    startMs: 2910,
    durationMs: 0,
    status: "complete",
    details: "The trace recorded the missing caption as an instant event.",
  },
  {
    id: "handoff",
    name: "Request an editor",
    startMs: 6280,
    durationMs: 2200,
    status: "running",
    details: "Waiting for an editor to pick up the issue.",
  },
]

const en = {
  "Review release": "Review release",
  "Collected readiness checks for Harbour’s next release.":
    "Collected readiness checks for Harbour’s next release.",
  "Load release notes": "Load release notes",
  "Loaded four changes from the prepared release notes.":
    "Loaded four changes from the prepared release notes.",
  "Verify assets": "Verify assets",
  "The approval image needs an updated caption.": "The approval image needs an updated caption.",
  "Flag missing caption": "Flag missing caption",
  "The trace recorded the missing caption as an instant event.":
    "The trace recorded the missing caption as an instant event.",
  "Request an editor": "Request an editor",
  "Waiting for an editor to pick up the issue.": "Waiting for an editor to pick up the issue.",
  "Release readiness": "Release readiness",
}
const copy = {
  en,
  "zh-CN": {
    "Review release": "审查发布",
    "Collected readiness checks for Harbour’s next release.": "汇总 Harbour 下一版本的就绪检查。",
    "Load release notes": "加载发布说明",
    "Loaded four changes from the prepared release notes.": "从已准备的发布说明中加载四项变更。",
    "Verify assets": "检查发布资源",
    "The approval image needs an updated caption.": "审批图片需要更新图注。",
    "Flag missing caption": "标记缺失图注",
    "The trace recorded the missing caption as an instant event.": "运行轨迹将缺失图注记录为即时事件。",
    "Request an editor": "请求编辑人员",
    "Waiting for an editor to pick up the issue.": "等待编辑人员接手问题。",
    "Release readiness": "发布就绪检查",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const localize = (value: string) =>
    Object.hasOwn(messages, value) ? messages[value as keyof typeof en] : value
  return (
    <RunTrace
      title={messages["Release readiness"]}
      spans={spans.map((span) => ({
        ...span,
        name: localize(span.name),
        details: typeof span.details === "string" ? localize(span.details) : span.details,
      }))}
    />
  )
}
