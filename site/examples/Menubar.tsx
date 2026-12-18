import { useState } from "react"
import { Menubar } from "@limo-ui/react"

export default function Example() {
  const [action, setAction] = useState("Draft open")
  return <div>
    <Menubar label="Document commands" menus={[
      { id: "file", label: "File", items: [{ id: "Draft saved", label: "Save draft" }] },
      { id: "view", label: "View", items: [{ id: "Reading view selected", label: "Reading view" }] },
    ]} onSelect={setAction} />
    <p role="status">{action}</p>
  </div>
}
