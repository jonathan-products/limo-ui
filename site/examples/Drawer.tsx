import { useState } from "react"
import { Drawer, Button, Switch } from "@limo-ui/react"

export default function Example() {
  const [enabled, setEnabled] = useState(true)
  return (
    <Drawer trigger={<Button variant="secondary">Preferences</Button>} title="Preferences">
      <Switch label="Email updates" checked={enabled} onCheckedChange={setEnabled} />
    </Drawer>
  )
}
