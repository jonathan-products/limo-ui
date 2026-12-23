import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, LiveTranscript, type TranscriptLine } from "@limo-ui/react"

const en = {
  guest: "Guest",
  assistant: "Assistant",
  question: "What is on today’s agenda?",
  answer: "We’ll start with the release checklist.",
  add: "Add next utterance",
  label: "Live transcript",
}
const copy = {
  en,
  "zh-CN": {
    guest: "访客",
    assistant: "助手",
    question: "今天的议程是什么？",
    answer: "我们先从发布检查清单开始。",
    add: "添加下一句话",
    label: "实时转录",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const sample: TranscriptLine[] = [
  { id: "guest", speaker: "Guest", text: "What is on today’s agenda?" },
  { id: "assistant", speaker: "Assistant", text: "We’ll start with the release checklist." },
]
export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [count, setCount] = useState(1)
  return (
    <div>
      <LiveTranscript
        label={m.label}
        lines={sample.slice(0, count).map((line) => ({
          ...line,
          speaker: line.id === "guest" ? m.guest : m.assistant,
          text: line.id === "guest" ? m.question : m.answer,
        }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={count >= sample.length}
        onClick={() => setCount((value) => value + 1)}
      >
        {m.add}
      </Button>
    </div>
  )
}
