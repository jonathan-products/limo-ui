import { useState } from "react"
import { MessageActions } from "@limo-ui/react"

export default function Example() {
  const [status, setStatus] = useState("")
  return (
    <div className="limo-prompt-stack">
      <p>The accessibility review identified three keyboard improvements.</p>
      <MessageActions
        copyText="The accessibility review identified three keyboard improvements."
        onEdit={() => setStatus("Edit requested.")}
        onRetry={() => setStatus("Retry requested.")}
      />
      {status && <div role="status">{status}</div>}
    </div>
  )
}
