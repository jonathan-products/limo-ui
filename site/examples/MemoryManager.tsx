import { useState } from "react"
import { MemoryManager } from "@limo-ui/react"

export default function Example() {
  const [memories, setMemories] = useState([
    { id: "tone", label: "Writing", text: "Use concise summaries with clear next steps." },
    { id: "timezone", label: "Workspace", text: "Schedule reports in UTC." },
  ])
  return (
    <MemoryManager
      memories={memories}
      onRemove={(id) => setMemories((entries) => entries.filter((entry) => entry.id !== id))}
    />
  )
}
