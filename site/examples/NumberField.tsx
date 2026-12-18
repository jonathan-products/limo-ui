import { Field, NumberField } from "@limo-ui/react"

export default function Example() {
  return (
    <Field label="Workshop seats" description="Reserve up to twelve seats.">
      <NumberField name="seats" defaultValue={2} min={1} max={12} />
    </Field>
  )
}
