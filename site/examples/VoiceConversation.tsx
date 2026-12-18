import { useState } from "react"
import { Button, VoiceConversation, type VoiceState } from "@limo-ui/react"

export default function Example() {
  const [state, setState] = useState<VoiceState>("idle")
  return (
    <div>
      <VoiceConversation
        state={state}
        level={state === "speaking" ? 0.8 : 0.2}
        onStart={() => setState("listening")}
        onStop={() => setState("idle")}
      />
      {state === "listening" && (
        <Button size="sm" variant="ghost" onClick={() => setState("speaking")}>
          Play response state
        </Button>
      )}
    </div>
  )
}
