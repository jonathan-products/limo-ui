import { useState } from "react"
import { ChatComposer } from "@limo-ui/react"

export default function Example() {
  const [last, setLast] = useState("")
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <ChatComposer onSend={setLast} placeholder="Write a message…" />
      {last && <output>Last message: {last}</output>}
    </div>
  )
}
