import { useState } from "react"
import { Field, Input, UnsavedChangesPrompt } from "@limo-ui/react"

const saved = "Studio notes"

export default function Example() {
  const [draft, setDraft] = useState(saved)
  const [departed, setDeparted] = useState(false)
  return (
    <div className="limo-form">
      <Field label="Draft title" description="Edit the title, then try leaving the demo.">
        <Input
          value={draft}
          onValueChange={(value) => {
            setDraft(value)
            setDeparted(false)
          }}
        />
      </Field>
      <UnsavedChangesPrompt
        dirty={draft !== saved}
        warnOnUnload={false}
        onLeave={() => {
          setDraft(saved)
          setDeparted(true)
        }}
      />
      {departed && <div role="status">Draft closed.</div>}
    </div>
  )
}
