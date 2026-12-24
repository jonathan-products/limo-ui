import { useState } from "react"
import { useLimoLocale, type LimoLocale, PromptSuggestions } from "@limo-ui/react"

const en = {
  summary: "Summarize",
  summaryPrompt: "Summarize the notes in three sentences.",
  improve: "Suggest edits",
  improvePrompt: "Suggest edits for clarity and tone.",
  tasks: "Find next steps",
  tasksPrompt: "Turn the decisions into a short action list.",
}
const copy = {
  en,
  "zh-CN": {
    summary: "总结",
    summaryPrompt: "用三句话总结笔记。",
    improve: "提出修改建议",
    improvePrompt: "提出有助于提升清晰度和语气的修改建议。",
    tasks: "寻找下一步",
    tasksPrompt: "将决定转化为简短的行动清单。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const suggestions = [
    { id: "summary", label: m.summary, prompt: m.summaryPrompt },
    { id: "improve", label: m.improve, prompt: m.improvePrompt },
    { id: "tasks", label: m.tasks, prompt: m.tasksPrompt },
  ]
  const [chosen, setChosen] = useState("")
  const draft = suggestions.find(({ id }) => id === chosen)?.prompt
  return (
    <div className="limo-prompt-stack">
      <PromptSuggestions suggestions={suggestions} onSelect={(_, id) => setChosen(id)} />
      {draft && <div role="status">{draft}</div>}
    </div>
  )
}
