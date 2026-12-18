import { useState } from "react"
import { PromptLibrary } from "@limo-ui/react"

const prompts = [
  {
    id: "summary",
    title: "Meeting summary",
    category: "Planning",
    prompt: "Summarize decisions, unresolved topics and action owners.",
  },
  {
    id: "report",
    title: "Weekly report",
    category: "Reporting",
    prompt: "List progress, risks and priorities for the coming week.",
  },
  {
    id: "review",
    title: "Design review",
    category: "Design",
    prompt: "Review this proposal for hierarchy, labeling and keyboard access.",
  },
]

export default function Example() {
  const [chosen, setChosen] = useState("")
  return (
    <div className="limo-prompt-stack">
      <PromptLibrary
        prompts={prompts}
        onUse={(_, id) => setChosen(prompts.find((item) => item.id === id)?.title ?? "")}
      />
      {chosen && <div role="status">{chosen} selected.</div>}
    </div>
  )
}
