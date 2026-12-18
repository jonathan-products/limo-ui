import { useState } from "react"
import { AgentSchedules } from "@limo-ui/react"

export default function Example() {
  const [schedules, setSchedules] = useState([
    { id: "digest", label: "Weekly digest", timing: "Monday · 09:00 UTC", enabled: true },
    { id: "qa", label: "Quality check", timing: "Friday · 16:30 UTC", enabled: false },
  ])
  return (
    <AgentSchedules
      schedules={schedules}
      onEnabledChange={(id, enabled) =>
        setSchedules((rows) => rows.map((row) => (row.id === id ? { ...row, enabled } : row)))
      }
    />
  )
}
