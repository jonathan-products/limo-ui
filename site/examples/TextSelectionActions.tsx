import { useState } from "react"
import { TextSelectionActions } from "@limo-ui/react"

export default function Example() {
  const [quote, setQuote] = useState("")
  return (
    <div className="limo-prompt-stack">
      <TextSelectionActions actions={[{ id: "quote", label: "Quote", onSelect: setQuote }]}>
        <p>Select a phrase in this response to quote it in your next message.</p>
      </TextSelectionActions>
      {quote && <output>“{quote}”</output>}
    </div>
  )
}
