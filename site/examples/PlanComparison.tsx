import { PlanComparison } from "@limo-ui/react"

const plans = [
  { id: "solo", name: "Solo" },
  { id: "team", name: "Team" },
  { id: "studio", name: "Studio" },
]
const features = [
  { id: "seats", label: "Seats", values: { solo: 1, team: 5, studio: 20 } },
  { id: "shared", label: "Shared library", values: { solo: false, team: true, studio: true } },
  {
    id: "review",
    label: "Review history",
    values: { solo: "30 days", team: "1 year", studio: "Unlimited" },
  },
]

export default function Example() {
  return <PlanComparison plans={plans} features={features} />
}
