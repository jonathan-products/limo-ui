import { useState } from "react"
import { FollowUpQuestions, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  sources: "Which sources support this?",
  risks: "What are the main risks?",
  actions: "What should happen next?",
}
const messages = {
  en,
  "zh-CN": {
    sources: "哪些来源可以支持这个结论？",
    risks: "主要风险有哪些？",
    actions: "接下来应该做什么？",
  },
} satisfies Record<LimoLocale, typeof en>
type QuestionId = keyof typeof en
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [question, setQuestion] = useState<"" | QuestionId>("")
  const questions = (["sources", "risks", "actions"] as const).map((id) => ({ id, question: copy[id] }))
  return (
    <div className="limo-prompt-stack">
      <FollowUpQuestions questions={questions} onAsk={(_, id) => setQuestion(id as QuestionId)} />
      {question && <div role="status">{copy[question]}</div>}
    </div>
  )
}
