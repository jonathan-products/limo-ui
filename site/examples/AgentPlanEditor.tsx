import { useRef, useState } from "react"
import { useLimoLocale, type LimoLocale, AgentPlanEditor, type PlanEditorStep } from "@limo-ui/react"

const en = {
  review: "Review the notes",
  outline: "Prepare an outline",
  summary: "Write a summary",
  outlineDetail: "Group the notes by topic.",
}
const copy = {
  en,
  "zh-CN": {
    review: "审查笔记",
    outline: "准备提纲",
    summary: "撰写摘要",
    outlineDetail: "按主题归类笔记。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const seq = useRef(0)
  const [steps, setSteps] = useState<(PlanEditorStep & { titleEdited?: boolean })[]>([
    { id: "review", title: "Review the notes", locked: true },
    { id: "outline", title: "Prepare an outline", details: "Group the notes by topic." },
    { id: "summary", title: "Write a summary" },
  ])
  return (
    <AgentPlanEditor
      steps={steps.map((step) => ({
        ...step,
        title:
          !step.titleEdited && Object.hasOwn(en, step.id)
            ? messages[step.id as keyof typeof en]
            : step.title,
        details: step.id === "outline" ? messages.outlineDetail : step.details,
      }))}
      onEdit={(id, title) =>
        setSteps((previous) =>
          previous.map((step) => (step.id === id ? { ...step, title, titleEdited: true } : step)),
        )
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
        setSteps((previous) => [...previous, { id, title, titleEdited: true }])
      }}
      onRemove={(id) => setSteps((previous) => previous.filter((step) => step.id !== id))}
    />
  )
}
