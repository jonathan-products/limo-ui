import { ContextMeter } from "@limo-ui/react"

export default function Example() {
  return (
    <ContextMeter
      label="Context window"
      max={128000}
      segments={[
        { label: "Chat", value: 42300 },
        { label: "Files", value: 21800 },
        { label: "Tools", value: 12100 },
      ]}
    />
  )
}
