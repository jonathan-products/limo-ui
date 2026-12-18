import { useState } from "react"
import { Button, LiveTranscript, type TranscriptLine } from "@limo-ui/react"

const sample: TranscriptLine[] = [
  { id: "guest", speaker: "Guest", text: "What is on today’s agenda?" },
  { id: "assistant", speaker: "Assistant", text: "We’ll start with the release checklist." },
]
export default function Example() {
  const [count, setCount] = useState(1)
  return (
    <div>
      <LiveTranscript lines={sample.slice(0, count)} />
      <Button
        variant="secondary"
        size="sm"
        disabled={count >= sample.length}
        onClick={() => setCount((value) => value + 1)}
      >
        Add next utterance
      </Button>
    </div>
  )
}
