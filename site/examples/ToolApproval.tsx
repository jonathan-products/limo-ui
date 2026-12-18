import { ToolApproval, type ToolApprovalRequest } from "@limo-ui/react"

const request: ToolApprovalRequest = {
  id: "review-weekly-brief",
  tool: "Publish weekly brief",
  risk: "medium",
  summary: "Make the research brief available to everyone in the workspace.",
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
      <dt>Audience</dt>
      <dd style={{ margin: 0 }}>Workspace members</dd>
    </dl>
  ),
}

export default function Example() {
  return (
    <ToolApproval
      request={request}
      onDecision={({ signal }) =>
        new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, 450)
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
