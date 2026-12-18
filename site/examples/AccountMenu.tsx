import { useState } from "react"
import { AccountMenu, Stack, Text } from "@limo-ui/react"

const items = [
  { id: "profile", label: "Profile" },
  { id: "settings", label: "Settings" },
]

export default function Example() {
  const [selection, setSelection] = useState<string>()
  return (
    <Stack align="start">
      <AccountMenu name="Avery Chen" fallback="AC" items={items} onSelect={setSelection} />
      {selection && (
        <Text role="status" size="sm">
          {items.find(({ id }) => id === selection)?.label} selected
        </Text>
      )}
    </Stack>
  )
}
