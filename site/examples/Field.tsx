import { useState } from "react"
import { Field, Input } from "@limo-ui/react"

export default function Example() {
  const [name, setName] = useState("")
  return (
    <Field
      label="Username"
      description="At least three characters."
      error={name && name.length < 3 ? "Name is too short." : undefined}
    >
      <Input value={name} onValueChange={setName} placeholder="Your name" />
    </Field>
  )
}
