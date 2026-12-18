import { useState } from "react"
import { ApprovalInbox, type ApprovalInboxRequest } from "@limo-ui/react"

const initial: readonly ApprovalInboxRequest[] = [
  {
    id: "brief",
    tool: "Publish weekly brief",
    summary: "Make the summary available to workspace members.",
    requester: "Maya",
    risk: "medium",
    details: "Audience: Workspace members of Harbour Research.",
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
      onDecision={async ({ decision, requestId, signal }) => {
        await new Promise<void>((resolve) => setTimeout(resolve, 400))
        if (signal.aborted) return { error: "Review was cancelled." }
        setRequests((items) => items.map((item) => (item.id === requestId ? { ...item, decision } : item)))
      }}
    />
  )
}
