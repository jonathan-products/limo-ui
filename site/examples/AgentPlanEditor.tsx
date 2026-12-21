import { useRef, useState } from "react"
import { AgentPlanEditor, type PlanEditorStep } from "@limo-ui/react"

export default function Example() {
  const seq = useRef(0)
  const [steps, setSteps] = useState<PlanEditorStep[]>([
    { id: "review", title: "Review the notes", locked: true },
    { id: "outline", title: "Prepare an outline", details: "Group the notes by topic." },
    { id: "summary", title: "Write a summary" },
  ])
  return (
    <AgentPlanEditor
      steps={steps}
      onEdit={(id, title) =>
        setSteps((previous) => previous.map((step) => (step.id === id ? { ...step, title } : step)))
      }
      onMove={(id, position) =>
        setSteps((previous) => {
          const moved = previous.find((step) => step.id === id)
          if (!moved) return previous
          const remaining = previous.filter((step) => step.id !== id)
          return [...remaining.slice(0, position), moved, ...remaining.slice(position)]
        })
      }
      onAdd={(title) => {
        const id = `step-${seq.current++}`
        setSteps((previous) => [...previous, { id, title }])
      }}
      onRemove={(id) => setSteps((previous) => previous.filter((step) => step.id !== id))}
    />
  )
}
