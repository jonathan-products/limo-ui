import { SuggestedEditReview } from "@limo-ui/react"

const edits = [
  {
    id: "summary",
    title: "Clarify the motion summary",
    before: "The control moves quickly.",
    after: "The control returns to rest in 220 ms.",
  },
]

export default function SuggestedEditReviewExample() {
  return <SuggestedEditReview label="Release notes review" edits={edits} />
}
