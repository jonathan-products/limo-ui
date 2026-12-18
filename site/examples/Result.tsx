import { useState } from "react"
import { Button, Result, Select, type ResultStatus } from "@limo-ui/react"

const outcomes = {
  error: {
    title: "Export stopped",
    description: "The workspace connection was interrupted.",
    details: "Your files remain in the workspace.",
    action: "Retry export",
  },
  warning: {
    title: "Export needs review",
    description: "Two files were skipped because they could not be read.",
    details: "The other 18 files are ready.",
    action: "Retry exporting the files skipped in the original workspace export",
  },
  info: {
    title: "Export queued",
    description: "Your workspace export will start after the current task.",
    details: "You can check the export again from this page.",
    action: "Check export",
  },
  success: {
    title: "Export ready",
    description: "All 20 files were collected.",
    details: "Workspace archive · 2.4 MB",
    action: "Reset example",
  },
}

const options = [
  { value: "error", label: "Error outcome" },
  { value: "warning", label: "Warning outcome" },
  { value: "info", label: "Information outcome" },
  { value: "success", label: "Success outcome" },
] as const

export default function Example() {
  const [status, setStatus] = useState<ResultStatus>("error")
  const { title, description, details, action } = outcomes[status]

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)", width: "100%" }}>
      <Select
        aria-label="Example outcome"
        options={options}
        value={status}
        onValueChange={(value) => {
          const option = options.find((option) => option.value === value)
          if (option) setStatus(option.value)
        }}
      />
      <Result
        title={title}
        description={description}
        details={details}
        status={status}
        actions={
          <Button onClick={() => setStatus(status === "success" ? "error" : "success")}>{action}</Button>
        }
      />
    </div>
  )
}
