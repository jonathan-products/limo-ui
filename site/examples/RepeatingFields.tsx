import { useId, useRef, useState } from "react"
import { Field, Input, RepeatingFields } from "@limo-ui/react"

export default function Example() {
  const prefix = useId()
  const next = useRef(1)
  const [rows, setRows] = useState([{ id: prefix + "-primary", initialAddress: "team@example.com" }])
  return (
    <RepeatingFields
      legend="Project contacts"
      items={rows}
      createItem={() => ({ id: prefix + "-" + next.current++, initialAddress: "" })}
      onItemsChange={setRows}
      minItems={1}
      maxItems={4}
      addLabel="Add contact"
      removeLabel={(_, index) => "Remove contact " + (index + 1)}
      renderItem={(row, index) => (
        <Field label={"Contact " + (index + 1)}>
          <Input name="contact" type="email" defaultValue={row.initialAddress} />
        </Field>
      )}
    />
  )
}
