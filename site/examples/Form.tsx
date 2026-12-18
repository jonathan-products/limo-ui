import { useState } from "react"
import { Button, Field, Form, Input } from "@limo-ui/react"

export default function Example() {
  const [submitted, setSubmitted] = useState("")
  return (
    <Form onFormSubmit={({ workspace }) => setSubmitted(String(workspace))}>
      <Field name="workspace" label="Workspace name" description="Use at least three characters.">
        <Input required minLength={3} placeholder="e.g. Paper Studio" />
      </Field>
      <Button type="submit">Save workspace</Button>
      {submitted && <div role="status">Saved {submitted} locally.</div>}
    </Form>
  )
}
