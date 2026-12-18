import { TraceFlameGraph } from "@limo-ui/react"

export default function Example() {
  return (
    <TraceFlameGraph
      label="Report draft"
      spans={[
        {
          id: "run",
          label: "Generate",
          start: 0,
          duration: 580,
          children: [
            { id: "retrieve", label: "Retrieve", start: 20, duration: 140 },
            { id: "write", label: "Write", start: 170, duration: 410 },
          ],
        },
      ]}
    />
  )
}
