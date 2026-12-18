import { ProductTour } from "@limo-ui/react"

const steps = [
  {
    id: "inbox",
    title: "Open your inbox",
    description: "New mentions, reviews, and assignments appear together.",
  },
  {
    id: "triage",
    title: "Triage updates",
    description: "Filter by review or assignment, then mark updates as read.",
  },
  {
    id: "settings",
    title: "Choose your digest",
    description: "Decide which updates should also reach your email.",
  },
]

export default function Example() {
  return <ProductTour steps={steps} />
}
