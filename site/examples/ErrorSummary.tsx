import { useId, useState } from "react"
import { Button, ErrorSummary, Field, Form, Input, type ErrorSummaryIssue } from "@limo-ui/react"

export default function Example() {
  const id = useId()
  const [issues, setIssues] = useState<ErrorSummaryIssue[]>([])
  const [saved, setSaved] = useState(false)
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        const label = String(new FormData(event.currentTarget).get("label") ?? "").trim()
        setIssues(
          label.length < 3
            ? [{ fieldId: id, message: "Enter a label with at least three characters." }]
            : [],
        )
        setSaved(label.length >= 3)
      }}
    >
      <ErrorSummary issues={issues} focusOnShow />
      <Field label="Address label" error={issues[0]?.message}>
        <Input
          name="label"
          id={id}
          placeholder="e.g. Studio"
          onValueChange={(label) => {
            setSaved(false)
            if (label.trim().length >= 3) setIssues([])
          }}
        />
      </Field>
      <Button type="submit">Save label</Button>
      {saved && <div role="status">Label saved.</div>}
    </Form>
  )
}
