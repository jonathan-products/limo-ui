import { MCPServerSetup, type MCPServerConfig } from "@limo-ui/react"
import { useState } from "react"

export default function MCPServerSetupExample() {
  const [config, setConfig] = useState<MCPServerConfig>()
  return (
    <>
      <MCPServerSetup
        defaultValue={{
          name: "Studio notes",
          transport: "streamable-http",
          url: "https://example.test/mcp",
        }}
        onSave={setConfig}
      />
      {config && (
        <p>
          {config.name} · {config.transport === "stdio" ? "Standard I/O" : "Streamable HTTP"}
        </p>
      )}
    </>
  )
}
