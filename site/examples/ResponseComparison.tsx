import { ResponseComparison } from "@limo-ui/react"

const variants = [
  { id: "summary", label: "Concise", content: "Try an async review and record a short decision summary." },
  {
    id: "structured",
    label: "Structured",
    content:
      "Share the prototype on Monday. Collect accessibility feedback first, then summarize decisions on Wednesday.",
  },
]

export default function Example() {
  return <ResponseComparison variants={variants} defaultValue="summary" />
}
