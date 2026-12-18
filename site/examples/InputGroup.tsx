import { useState } from "react"
import { Button, Field, Form, Input, InputGroup } from "@limo-ui/react"

export default function Example() {
  const [preview, setPreview] = useState("")
  return (
    <Form onFormSubmit={({ handle }) => setPreview(String(handle))}>
      <Field name="handle" label="Public profile">
        <InputGroup
          leading={<span aria-hidden="true">@</span>}
          trailing={
            <Button type="submit" variant="secondary">
              Preview
            </Button>
          }
        >
          <Input required placeholder="mila" pattern="[A-Za-z0-9_]+" />
        </InputGroup>
      </Field>
      {preview && <div role="status">Public profile for @{preview}</div>}
    </Form>
  )
}
