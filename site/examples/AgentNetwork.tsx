import { AgentNetwork, type AgentHandoff, type AgentNetworkAgent } from "@limo-ui/react"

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

export default function Example() {
  return <AgentNetwork title="Release readiness agents" agents={agents} handoffs={handoffs} />
}
