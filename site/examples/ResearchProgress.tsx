import { Button, ResearchProgress, type ResearchStep } from "@limo-ui/react"
import { useState } from "react"

const initial: ResearchStep[] = [
  { id: "scope", label: "Define criteria", status: "complete" },
  {
    id: "find",
    label: "Find component references",
    status: "running",
    detail: "Reviewing public examples",
  },
  { id: "summary", label: "Summarize findings", status: "queued" },
]

export default function ResearchProgressExample() {
  const [steps, setSteps] = useState(initial)
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <ResearchProgress label="Research progress" steps={steps} />
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          setSteps((steps) => {
            const current = steps.findIndex((step) => step.status === "running")
            if (current === -1) return initial
            return steps.map((step, index) =>
              index === current
                ? { ...step, status: "complete", detail: undefined }
                : index === current + 1
                  ? { ...step, status: "running" }
                  : step,
            )
          })
        }
      >
        {steps.every((step) => step.status === "complete") ? "Replay research" : "Finish current step"}
      </Button>
    </div>
  )
}
