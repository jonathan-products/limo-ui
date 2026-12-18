import { useState } from "react"
import { SplitButton, Stack, Text } from "@limo-ui/react"

const items = [
  { id: "csv", label: "Export CSV" },
  { id: "json", label: "Export JSON" },
]

export default function Example() {
  const [chosen, setChosen] = useState("PDF")
  return (
    <Stack gap={2} align="start">
      <SplitButton
        actionLabel="Export PDF"
        menuLabel="Export formats"
        onAction={() => setChosen("PDF")}
        items={items}
        onSelect={(id) => setChosen(id.toUpperCase())}
      />
      <Text role="status" size="sm" tone="muted">
        Format: {chosen}
      </Text>
    </Stack>
  )
}
