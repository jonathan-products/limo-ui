import { useState } from "react"
import { AITask, BorderBeam, Button, ChatComposer } from "@limo-ui/react"

export default function Example() {
  const [active, setActive] = useState(false)
  const [faded, setFaded] = useState(false)
  function change(next: boolean) {
    setFaded(false)
    setActive(next)
  }

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", inlineSize: "min(100%, 32rem)" }}>
      <div>
        <Button variant="secondary" size="sm" aria-pressed={active} onClick={() => change(!active)}>
          Simulate activity
        </Button>
      </div>
      <BorderBeam active={active} onFadeOutEnd={() => setFaded(true)}>
        <ChatComposer
          loading={active}
          onSend={() => change(true)}
          onStop={() => change(false)}
          placeholder="Ask about the project…"
        />
      </BorderBeam>
      <BorderBeam active={active} variant="pulse">
        <AITask
          title="Summarize project notes"
          steps={[
            { id: "sources", label: "Read source notes", status: "complete" },
            { id: "outline", label: "Draft outline", status: active ? "running" : "pending" },
          ]}
        />
      </BorderBeam>
      <BorderBeam active={active} variant="line" palette="accent">
        <Button size="sm" variant="secondary" onClick={() => change(!active)}>
          {active ? "Stop draft" : "Run draft"}
        </Button>
      </BorderBeam>
      <output>{active ? "Working" : faded ? "Activity ended" : "Ready"}</output>
    </div>
  )
}
