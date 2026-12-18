import { useState } from "react"
import { FollowUpQuestions } from "@limo-ui/react"

const questions = [
  { id: "sources", question: "Which sources support this?" },
  { id: "risks", question: "What are the main risks?" },
  { id: "actions", question: "What should happen next?" },
]

export default function Example() {
  const [question, setQuestion] = useState("")
  return (
    <div className="limo-prompt-stack">
      <FollowUpQuestions questions={questions} onAsk={setQuestion} />
      {question && <div role="status">{question}</div>}
    </div>
  )
}
