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

export default function Example() {
  const [requests, setRequests] = useState(initial)
  return (
    <ApprovalInbox
      requests={requests}
      onDecision={async ({ decision, requestId, signal, arguments: submitted, edited }) => {
        await new Promise<void>((resolve) => setTimeout(resolve, 400))
        if (signal.aborted) return { error: "Review was cancelled." }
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
