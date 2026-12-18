import { useState } from "react"
import { VoiceActivityIndicator } from "@limo-ui/react"

export default function Example() {
  const [level, setLevel] = useState(0.5)
  return (
    <div>
      <VoiceActivityIndicator state={level ? "speaking" : "idle"} level={level} />
      <label>
        Sample level{" "}
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={level}
          onChange={(event) => setLevel(event.currentTarget.valueAsNumber)}
        />
      </label>
    </div>
  )
}
