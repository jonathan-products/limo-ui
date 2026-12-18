import { SankeyChart, type SankeyLink, type SankeyNode } from "@limo-ui/react"

const nodes: readonly SankeyNode[] = [
  { id: "partner", label: "Partner referrals", layer: 0 },
  { id: "organic", label: "Organic search", layer: 0 },
  { id: "review", label: "Review", layer: 1 },
  { id: "qualified", label: "Qualified", layer: 2 },
  { id: "followup", label: "Follow-up", layer: 2 },
  { id: "closed", label: "Closed", layer: 2 },
]

const links: readonly SankeyLink[] = [
  { id: "partner-review", source: "partner", target: "review", value: 80 },
  { id: "organic-review", source: "organic", target: "review", value: 52 },
  { id: "review-qualified", source: "review", target: "qualified", value: 68 },
  { id: "review-followup", source: "review", target: "followup", value: 40 },
  { id: "review-closed", source: "review", target: "closed", value: 24 },
]

export default function Example() {
  return (
    <SankeyChart
      title="Referral pipeline"
      nodes={nodes}
      links={links}
      formatValue={(value) => value + " referrals"}
    />
  )
}
