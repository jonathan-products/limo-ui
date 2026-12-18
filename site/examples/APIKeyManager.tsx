import { APIKeyManager, type APIKeySummary } from "@limo-ui/react"
import { useState } from "react"

export default function APIKeyManagerExample() {
  const [keys, setKeys] = useState<APIKeySummary[]>([
    { id: "studio-runner", name: "Studio runner", prefix: "demo01", lastUsed: "today", status: "active" },
  ])

  return (
    <APIKeyManager
      label="Workspace API keys"
      keys={keys}
      onCreate={(name) =>
        setKeys((items) => [
          ...items,
          { id: crypto.randomUUID(), name, prefix: "demo" + (items.length + 1), status: "active" },
        ])
      }
      onRevoke={(id) =>
        setKeys((items) => items.map((key) => (key.id === id ? { ...key, status: "revoked" } : key)))
      }
    />
  )
}
