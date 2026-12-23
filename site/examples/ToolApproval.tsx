import { useLimoLocale, type LimoLocale, ToolApproval, type ToolApprovalRequest } from "@limo-ui/react"

const en = {
  title: "Publish weekly brief",
  summary: "Share the research brief with the selected audience.",
  audience: "Audience",
  note: "Summary note",
  appendix: "Include appendix",
  collection: "Collection",
  document: "Document",
  brief: "Weekly brief",
  original: "Original audience",
  error: "That audience is unavailable.",
}
const copy = {
  en,
  "zh-CN": {
    title: "发布每周简报",
    summary: "与所选受众共享研究简报。",
    audience: "受众",
    note: "摘要备注",
    appendix: "包含附录",
    collection: "归档集合",
    document: "文档",
    brief: "每周简报",
    original: "原始受众",
    error: "该受众不可用。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const unavailableAudience = "sample-unavailable-audience"

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const request: ToolApprovalRequest = {
    id: "review-weekly-brief",
    tool: messages.title,
    risk: "medium",
    summary: messages.summary,
    allowEdit: true,
    arguments: [
      {
        type: "text",
        name: "audience",
        label: messages.audience,
        value: "Workspace members",
        required: true,
      },
      { type: "textarea", name: "note", label: messages.note, value: "The latest research and decisions." },
      { type: "boolean", name: "appendix", label: messages.appendix, value: false },
      {
        type: "text",
        name: "collection",
        label: messages.collection,
        value: "Research archive",
        readOnly: true,
      },
    ],
    details: (
      <dl
        style={{
          margin: 0,
          display: "grid",
          gap: "var(--limo-space-1) var(--limo-space-3)",
          gridTemplateColumns: "auto 1fr",
        }}
      >
        <dt>{messages.document}</dt>
        <dd style={{ margin: 0 }}>{messages.brief}</dd>
        <dt>{messages.original}</dt>
        <dd lang="en" style={{ margin: 0 }}>
          Workspace members
        </dd>
      </dl>
    ),
  }

  return (
    <ToolApproval
      request={request}
      formatError={(error) => (error === unavailableAudience ? messages.error : error)}
      onDecision={({ signal, arguments: submitted }) =>
        new Promise<void | { error: string }>((resolve, reject) => {
          const timer = setTimeout(() => {
            resolve(
              submitted?.audience === "Unavailable group" ? { error: unavailableAudience } : undefined,
            )
          }, 450)
          signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer)
              reject(signal.reason)
            },
            { once: true },
          )
        })
      }
    />
  )
}
