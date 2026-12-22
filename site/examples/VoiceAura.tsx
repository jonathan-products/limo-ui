import { useState } from "react"
import { Button, ChatComposer, Segmented, VoiceAura, type VoiceAuraState } from "@limo-ui/react"

const states = [
  { value: "idle", label: "Idle" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
  { value: "speaking", label: "Speaking" },
  { value: "muted", label: "Muted" },
  { value: "error", label: "Error" },
] as const

function sample() {
  return 0.46 + Math.sin(performance.now() / 250) * 0.34
}

export default function Example() {
  const [state, setState] = useState<VoiceAuraState>("listening")
  const [active, setActive] = useState(true)
  const [liveSample, setLiveSample] = useState(false)
  const [level, setLevel] = useState(0.45)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-5)", inlineSize: "min(100%, 32rem)" }}>
      <VoiceAura state={state} active={active} level={liveSample ? sample : level}>
        <ChatComposer
          label="Voice composer message"
          onSend={() => setState("thinking")}
          placeholder="Type or simulate a voice message…"
        />
      </VoiceAura>
      <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
        <Segmented
          aria-label="Voice state"
          options={states}
          value={state}
          onValueChange={(next) => {
            const supported = states.find(({ value }) => value === next)
            if (supported) setState(supported.value)
          }}
        />
        <label>
          Sample level{" "}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={level}
            disabled={liveSample}
            onChange={(event) => setLevel(event.currentTarget.valueAsNumber)}
          />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={liveSample}
            onClick={() => setLiveSample(!liveSample)}
          >
            Simulate voice level
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={active} onClick={() => setActive(!active)}>
            Show aura
          </Button>
        </div>
      </div>
      <output>{states.find(({ value }) => value === state)?.label}</output>
    </div>
  )
}
