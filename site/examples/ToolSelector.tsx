import { useState } from "react"
import { ToolSelector } from "@limo-ui/react"

const tools = [
  { id: "search", label: "Search workspace", detail: "Read-only" },
  { id: "preview", label: "Preview files", detail: "Read-only" },
  { id: "share", label: "Share a file", detail: "Requires approval", disabled: true },
]

export default function Example() {
  const [value, setValue] = useState(["search"])
  return <ToolSelector tools={tools} value={value} onValueChange={setValue} />
}
