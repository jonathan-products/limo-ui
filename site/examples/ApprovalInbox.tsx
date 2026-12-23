import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { ApprovalInbox, type ApprovalInboxRequest } from "@limo-ui/react"

const initial: readonly ApprovalInboxRequest[] = [
  {
    id: "brief",
    tool: "Publish weekly brief",
    summary: "Share the summary with the selected audience.",
    requester: "Maya",
    risk: "medium",
    details: "The proposed audience is everyone in the Harbour Research workspace.",
    allowEdit: true,
    arguments: [
      { type: "text", name: "audience", label: "Audience", value: "Workspace members", required: true },
      { type: "boolean", name: "appendix", label: "Include appendix", value: false },
    ],
  },
  {
    id: "archive",
    tool: "Archive pilot notes",
    summary: "Move the notes from active projects to the archive.",
    requester: "Jun",
    risk: "low",
  },
  {
    id: "vendor",
    tool: "Send vendor packet",
    requester: "Sam",
    risk: "high",
    decision: "reject",
  },
]

const en = {
  title: "Approval inbox",
  brief: "Publish weekly brief",
  summaryBrief: "Share the summary with the selected audience.",
  details: "The proposed audience is everyone in the Harbour Research workspace.",
  audience: "Audience",
  appendix: "Include appendix",
  archive: "Archive pilot notes",
  summaryArchive: "Move the notes from active projects to the archive.",
  vendor: "Send vendor packet",
  cancelled: "Review was cancelled.",
}
const messages = {
  en,
  "zh-CN": {
    title: "审批收件箱",
    brief: "发布每周简报",
    summaryBrief: "将摘要分享给所选受众。",
    details: "拟分享的受众为 Harbour Research 工作区中的所有成员。",
    audience: "受众",
    appendix: "包含附录",
    archive: "归档试点笔记",
    summaryArchive: "将笔记从进行中的项目移至归档。",
    vendor: "发送供应商资料包",
    cancelled: "审核已取消。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [requests, setRequests] = useState(initial)
  const localized = requests.map((request) => {
    if (request.id === "brief")
      return {
        ...request,
        tool: copy.brief,
        summary: copy.summaryBrief,
        searchAliases: [
          messages.en.brief,
          messages.en.summaryBrief,
          messages["zh-CN"].brief,
          messages["zh-CN"].summaryBrief,
        ],
        details: copy.details,
        arguments: request.arguments?.map((argument) => ({
          ...argument,
          label: argument.name === "audience" ? copy.audience : copy.appendix,
        })),
      }
    if (request.id === "archive")
      return {
        ...request,
        tool: copy.archive,
        summary: copy.summaryArchive,
        searchAliases: [
          messages.en.archive,
          messages.en.summaryArchive,
          messages["zh-CN"].archive,
          messages["zh-CN"].summaryArchive,
        ],
      }
    if (request.id === "vendor")
      return {
        ...request,
        tool: copy.vendor,
        searchAliases: [messages.en.vendor, messages["zh-CN"].vendor],
      }
    return request
  })
  return (
    <ApprovalInbox
      title={copy.title}
      requests={localized}
      onDecision={async ({ decision, requestId, signal, arguments: submitted, edited }) => {
        await new Promise<void>((resolve) => setTimeout(resolve, 400))
        if (signal.aborted) return { error: copy.cancelled }
        setRequests((items) =>
          items.map((item) =>
            item.id === requestId
              ? { ...item, decision, resolvedArguments: submitted, resolvedEdited: edited }
              : item,
          ),
        )
      }}
    />
  )
}
