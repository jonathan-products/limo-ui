import { Field, PasswordField } from "@limo-ui/react"

export default function Example() {
  return (
    <Field label="Sample passphrase" description="Toggle the eye to check the text.">
      <PasswordField autoComplete="new-password" defaultValue="sample-only" />
    </Field>
  )
}
