import { useState } from "react"
import { Button, ContextMenu } from "@limo-ui/react"

export default function Example() {
  const [state, setState] = useState("Cover image")
  return <ContextMenu items={[{ id: "pinned", label: "Pin asset" }, { id: "hidden", label: "Hide asset" }]} onSelect={(id) => setState(id === "pinned" ? "Cover image · pinned" : "Cover image · hidden")}>
    <Button variant="secondary">{state}</Button>
  </ContextMenu>
}
