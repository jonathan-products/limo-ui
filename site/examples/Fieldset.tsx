import { useState } from "react"
import { Checkbox, Field, Fieldset, Input } from "@limo-ui/react"

export default function Example() {
  const [editing, setEditing] = useState(true)
  return (
    <div className="limo-form">
      <Checkbox label="Allow editing" checked={editing} onCheckedChange={setEditing} />
      <Fieldset legend="Contact person" disabled={!editing}>
        <Field label="Full name">
          <Input autoComplete="name" defaultValue="Mila Chen" />
        </Field>
      </Fieldset>
    </div>
  )
}
