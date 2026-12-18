import { useState } from "react"
import { ContextPicker } from "@limo-ui/react"

const options = [
  { id: "notes", label: "Meeting notes", detail: "3 documents" },
  { id: "brief", label: "Project brief", detail: "Updated today" },
  { id: "support", label: "Support archive", detail: "Access required", disabled: true },
]

export default function Example() {
  const [value, setValue] = useState(["brief"])
  return <ContextPicker options={options} value={value} onValueChange={setValue} />
}
