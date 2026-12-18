import { useState } from "react"
import { AgentChangeLedger, type AgentChange } from "@limo-ui/react"

export default function Example() {
  const [changes, setChanges] = useState<AgentChange[]>([
    { id: "outline", title: "Created outline" },
    { id: "draft", title: "Wrote first draft", dependsOn: ["outline"] },
    { id: "summary", title: "Generated summary", dependsOn: ["draft"] },
  ])
  return (
    <AgentChangeLedger
      changes={changes}
      onUndo={(id, affected) =>
        setChanges((previous) => {
          const undone = new Set([id, ...affected])
          return previous.map((entry) => (undone.has(entry.id) ? { ...entry, undone: true } : entry))
        })
      }
    />
  )
}
