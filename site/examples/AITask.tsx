import { useEffect, useState } from "react"
import { AITask } from "@limo-ui/react"

const steps = [
  ["Read project brief", "Read the outline and notes."],
  ["Research competitors", "Compare feature lists and pricing."],
  ["Analyze findings", "Look for overlapping themes."],
  ["Draft report", "Prepare a one-page summary."],
]
export default function Example() {
  const [current, setCurrent] = useState(2)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (!running || paused || current === steps.length) return
    const id = setTimeout(() => setCurrent((n) => n + 1), 1700)
    return () => clearTimeout(id)
  }, [current, paused, running])
  return (
    <AITask
      title="Market research"
      paused={paused}
      steps={steps.map(([label, details], index) => ({
        id: label,
        label,
        details,
        status: index < current ? "complete" : index === current ? "running" : "pending",
      }))}
      onPause={() => setPaused(true)}
      onResume={() => {
        setRunning(true)
        setPaused(false)
      }}
      onRetry={() => {
        setCurrent(0)
        setRunning(true)
      }}
    />
  )
}
