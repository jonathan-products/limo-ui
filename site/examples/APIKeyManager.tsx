import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { APIKeyManager, type APIKeySummary } from "@limo-ui/react"
import { useState } from "react"

const en = { title: "Workspace API keys", runner: "Studio runner", today: "today", empty: "No keys yet." }
const messages = {
  en,
  "zh-CN": { title: "工作区 API 密钥", runner: "Studio 运行器", today: "今天", empty: "暂无密钥。" },
} satisfies Record<LimoLocale, typeof en>

export default function APIKeyManagerExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [keys, setKeys] = useState<APIKeySummary[]>([
    { id: "studio-runner", name: "Studio runner", prefix: "demo01", lastUsed: "today", status: "active" },
  ])

  return (
    <APIKeyManager
      label={copy.title}
      emptyMessage={copy.empty}
      keys={keys.map((key) =>
        key.id === "studio-runner" ? { ...key, name: copy.runner, lastUsed: copy.today } : key,
      )}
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
