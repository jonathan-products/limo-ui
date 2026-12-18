import { useState } from "react"
import { AlertDialog, Button } from "@limo-ui/react"

export default function Example() {
  const [discarded, setDiscarded] = useState(false)
  return <AlertDialog trigger={<Button variant="secondary">Discard draft</Button>} title="Discard this draft?" description="The current draft will be cleared." confirmLabel="Discard" onConfirm={() => setDiscarded(true)}>
    {discarded ? "The demo draft has already been cleared." : "Draft: Welcome to the team"}
  </AlertDialog>
}
