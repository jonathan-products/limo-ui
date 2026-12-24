import { useLimoLocale, type LimoLocale, MCPServerSetup, type MCPServerConfig } from "@limo-ui/react"
import { useState } from "react"

const en = {
  stdio: "Standard I/O",
  server: "Studio notes",
}
const copy = {
  en,
  "zh-CN": {
    stdio: "标准输入/输出",
    server: "工作室笔记",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function MCPServerSetupExample() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [config, setConfig] = useState<MCPServerConfig>()
  return (
    <>
      <MCPServerSetup
        defaultValue={{
          name: m.server,
          transport: "streamable-http",
          url: "https://example.test/mcp",
        }}
        onSave={setConfig}
      />
      {config && (
        <p>
          {config.name} · {config.transport === "stdio" ? m.stdio : "Streamable HTTP"}
        </p>
      )}
    </>
  )
}
