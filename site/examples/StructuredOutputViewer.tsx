import { StructuredOutputViewer } from "@limo-ui/react"

const output = {
  status: "complete",
  sources: 3,
  result: { theme: "Soft", checks: ["contrast", "focus", "reduced motion"], passed: true },
}

export default function StructuredOutputViewerExample() {
  return <StructuredOutputViewer label="Structured run result" value={output} />
}
