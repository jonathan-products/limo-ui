import { ToolCallInspector, type InspectedToolCall } from "@limo-ui/react"

const calls: InspectedToolCall[] = [
  {
    id: "read",
    name: "Read brief",
    status: "completed",
    input: '{ "file": "brief.md" }',
    output: '{ "lines": 24 }',
    durationMs: 23,
  },
  {
    id: "save",
    name: "Save summary",
    status: "failed",
    input: '{ "file": "summary.md" }',
    error: "The sample draft is locked.",
    durationMs: 5,
  },
]

export default function Example() {
  return <ToolCallInspector calls={calls} />
}
