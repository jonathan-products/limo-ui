import { useEffect, useState } from "react"
import { Button, StreamingMarkdown } from "@limo-ui/react"

const reply = [
  "### Review notes",
  "Start with the **keyboard path** before adjusting the interaction details.",
  "- Check focus after closing the dialog.\n- Confirm the settings persist.",
  "> Record issues with the exact component and interaction.",
].join("\n\n")

export default function Example() {
  const [shown, setShown] = useState(reply.length)
  const streaming = shown < reply.length
  useEffect(() => {
    if (!streaming) return
    const timer = window.setInterval(() => setShown((length) => Math.min(length + 8, reply.length)), 65)
    return () => window.clearInterval(timer)
  }, [streaming])
  return (
    <div className="limo-prompt-stack">
      <Button size="sm" variant="secondary" onClick={() => setShown(0)} disabled={streaming}>
        Replay stream
      </Button>
      <StreamingMarkdown markdown={reply.slice(0, shown)} streaming={streaming} />
    </div>
  )
}
