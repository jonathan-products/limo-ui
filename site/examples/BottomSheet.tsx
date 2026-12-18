import { useState } from "react"
import { BottomSheet, Button } from "@limo-ui/react"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [share, setShare] = useState("Private")
  return <BottomSheet title="Share access" open={open} onOpenChange={setOpen} trigger={<Button variant="secondary">{share}</Button>}>
    <Button onClick={() => { setShare("Workspace access"); setOpen(false) }}>Share with workspace</Button>
  </BottomSheet>
}
