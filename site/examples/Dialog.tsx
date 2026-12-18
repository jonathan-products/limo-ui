import { useState } from "react"
import { Dialog, Button, Input, Field } from "@limo-ui/react"

export default function Example() {
  const [name, setName] = useState("Edit profile")
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      title="Edit profile"
      trigger={<Button variant="secondary">{name}</Button>}
      open={open}
      onOpenChange={setOpen}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const next = String(new FormData(e.currentTarget).get("name")).trim()
          if (next) {
            setName(next)
            setOpen(false)
          }
        }}
      >
        <Field label="Display name">
          <Input name="name" defaultValue={name} maxLength={40} required />
        </Field>
        <Button type="submit" style={{ marginTop: 16 }}>
          Save changes
        </Button>
      </form>
    </Dialog>
  )
}
