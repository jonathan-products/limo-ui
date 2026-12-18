import { useState } from "react"
import { Popover, Button, Checkbox } from "@limo-ui/react"

export default function Example() {
  const [checked, setChecked] = useState(true)
  return (
    <Popover title="Export options" trigger={<Button variant="secondary">Export options</Button>}>
      <Checkbox label="Include metadata" checked={checked} onCheckedChange={setChecked} />
    </Popover>
  )
}
