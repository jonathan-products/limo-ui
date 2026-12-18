import { useState } from "react"
import { PromptSuggestions } from "@limo-ui/react"

const suggestions = [
  { id: "summary", label: "Summarize", prompt: "Summarize the notes in three sentences." },
  { id: "improve", label: "Suggest edits", prompt: "Suggest edits for clarity and tone." },
  { id: "tasks", label: "Find next steps", prompt: "Turn the decisions into a short action list." },
]

export default function Example() {
  const [draft, setDraft] = useState("")
  return (
    <div className="limo-prompt-stack">
      <PromptSuggestions suggestions={suggestions} onSelect={setDraft} />
      {draft && <div role="status">{draft}</div>}
    </div>
  )
}
