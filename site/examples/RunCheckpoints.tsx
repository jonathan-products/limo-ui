import { useState } from "react"
import { RunCheckpoints } from "@limo-ui/react"

const entries = [
  { id: "brief", title: "Brief loaded", description: "Reference files are ready." },
  { id: "outline", title: "Outline drafted", description: "Three sections are ready for review." },
]

export default function Example() {
  const [current, setCurrent] = useState("outline")
  return (
    <RunCheckpoints
      checkpoints={entries.map((entry) => ({ ...entry, current: entry.id === current }))}
      onRestore={setCurrent}
    />
  )
}
