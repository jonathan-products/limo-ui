import { LogExplorer, type LogEntry } from "@limo-ui/react"

const entries: LogEntry[] = [
  { id: "1", time: "09:18:03", level: "info", message: "Started preview build" },
  { id: "2", time: "09:18:04", level: "debug", message: "Loaded theme tokens" },
  { id: "3", time: "09:18:06", level: "warning", message: "Skipping missing optional thumbnail" },
  { id: "4", time: "09:18:07", level: "info", message: "Preview published" },
]

export default function LogExplorerExample() {
  return <LogExplorer label="Preview build logs" entries={entries} />
}
