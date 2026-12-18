import { Button, GeneratedImageReveal } from "@limo-ui/react"
import { useEffect, useState } from "react"

export default function GeneratedImageRevealExample() {
  const [generating, setGenerating] = useState(false)
  useEffect(() => {
    if (!generating) return
    const timer = setTimeout(() => setGenerating(false), 800)
    return () => clearTimeout(timer)
  }, [generating])

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <GeneratedImageReveal
        alt="Still water framed by rocks"
        status={generating ? "generating" : "ready"}
        src="./photos/lake.jpg"
        aspectRatio={4 / 3}
      />
      <Button variant="secondary" onClick={() => setGenerating(true)} disabled={generating}>
        Replay reveal
      </Button>
    </div>
  )
}
