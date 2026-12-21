import { ToolApproval, type ToolApprovalRequest } from "@limo-ui/react"

const request: ToolApprovalRequest = {
  id: "review-weekly-brief",
  tool: "Publish weekly brief",
  risk: "medium",
  summary: "Share the research brief with the selected audience.",
  allowEdit: true,
  arguments: [
    { type: "text", name: "audience", label: "Audience", value: "Workspace members", required: true },
    { type: "textarea", name: "note", label: "Summary note", value: "The latest research and decisions." },
    { type: "boolean", name: "appendix", label: "Include appendix", value: false },
    { type: "text", name: "collection", label: "Collection", value: "Research archive", readOnly: true },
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
      <dt>Document</dt>
      <dd style={{ margin: 0 }}>Weekly brief</dd>
      <dt>Original audience</dt>
      <dd style={{ margin: 0 }}>Workspace members</dd>
    </dl>
  ),
}

export default function Example() {
  return (
    <ToolApproval
      request={request}
      onDecision={({ signal, arguments: submitted }) =>
        new Promise<void | { error: string }>((resolve, reject) => {
          const timer = setTimeout(() => {
            resolve(
              submitted?.audience === "Unavailable group"
                ? { error: "That audience is unavailable." }
                : undefined,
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
