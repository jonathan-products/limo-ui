import { useState } from "react"
import { Button, ThinkingOrb, type ThinkingOrbState } from "@limo-ui/react"

const phases = {
  idle: "Ready",
  thinking: "Thinking",
  searching: "Searching references",
  working: "Running tools",
  composing: "Writing response",
} satisfies Record<ThinkingOrbState, string>

export default function Example() {
  const [state, setState] = useState<ThinkingOrbState>("thinking")
  const [paused, setPaused] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", justifyItems: "start" }}>
      <ThinkingOrb state={state} size={64} paused={paused} decorative />
      <div role="status" style={{ display: "flex", alignItems: "center", gap: "var(--limo-space-2)" }}>
        <ThinkingOrb state={state} size={20} paused={paused} decorative />
        {phases[state]}
      </div>
      <div
        role="group"
        aria-label="Agent phase"
        style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}
      >
        {(Object.keys(phases) as ThinkingOrbState[]).map((phase) => (
          <Button
            key={phase}
            variant="secondary"
            size="sm"
            aria-pressed={phase === state}
            onClick={() => setState(phase)}
          >
            {phases[phase]}
          </Button>
        ))}
        <Button variant="secondary" size="sm" onClick={() => setPaused(!paused)}>
          {paused ? "Resume motion" : "Pause motion"}
        </Button>
      </div>
    </div>
  )
}
