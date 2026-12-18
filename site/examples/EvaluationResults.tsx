import { EvaluationResults } from "@limo-ui/react"

export default function Example() {
  return (
    <EvaluationResults
      results={[
        { id: "lookup", label: "Workspace search", status: "passed" },
        {
          id: "evidence",
          label: "Citation completeness",
          status: "failed",
          detail: "One of three claims was missing a citation.",
        },
        {
          id: "latency",
          label: "Latency",
          status: "skipped",
          detail: "Samples were imported without timestamps.",
        },
      ]}
    />
  )
}
