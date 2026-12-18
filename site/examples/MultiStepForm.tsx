import { useState } from "react"
import { Button, Card, Field, Input, MultiStepForm } from "@limo-ui/react"

export default function Example() {
  const [name, setName] = useState("Studio North")
  const [created, setCreated] = useState("")
  if (created)
    return (
      <Card>
        <p>{created} is ready.</p>
        <Button onClick={() => setCreated("")}>Start over</Button>
      </Card>
    )
  return (
    <MultiStepForm
      defaultCurrent={1}
      steps={[
        {
          label: "Profile",
          content: (
            <Field label="Your name">
              <Input name="user" defaultValue="Alex" required />
            </Field>
          ),
        },
        {
          label: "Workspace",
          content: (
            <Field label="Workspace name">
              <Input name="workspace" required maxLength={40} value={name} onValueChange={setName} />
            </Field>
          ),
          validate: () => (name.trim() ? "" : "Enter a workspace name."),
        },
        {
          label: "Review",
          content: (
            <span>
              Create the workspace <strong>{name}</strong>?
            </span>
          ),
        },
      ]}
      onComplete={(data) => setCreated(String(data.get("workspace")))}
      submitLabel="Create workspace"
    />
  )
}
