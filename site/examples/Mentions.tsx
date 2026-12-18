import { useState } from "react"
import { Button, Field, Mentions, type MentionOption } from "@limo-ui/react"

const people = [
  { value: "alice", label: "Alice Chen" },
  { value: "ava", label: "Ava Martin", disabled: true },
  { value: "bastien", label: "Bastien Roche" },
  { value: "maya", label: "Maya Okafor" },
] satisfies readonly MentionOption[]

export default function Example() {
  const [preview, setPreview] = useState("")
  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setPreview(String(new FormData(event.currentTarget).get("message") ?? ""))
      }}
    >
      <Field label="Team message" description="Type @ to mention a teammate.">
        <Mentions
          name="message"
          rows={3}
          options={people}
          placeholder="Ask a teammate to review the draft…"
        />
      </Field>
      <Button type="submit" variant="secondary">
        Preview message
      </Button>
      {preview && <output style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{preview}</output>}
    </form>
  )
}
