import { useState } from "react"
import { AssigneePicker, Stack, Text } from "@limo-ui/react"

const people = [
  { id: "avery", name: "Avery Chen" },
  { id: "mira", name: "Mira Patel" },
  { id: "sam", name: "Sam Torres", disabled: true },
]

export default function Example() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Stack gap={2} align="start">
      <Text weight="semibold">Design review</Text>
      <AssigneePicker people={people} value={value} onValueChange={setValue} />
      <Text role="status" tone="muted" size="sm">
        {people.find(({ id }) => id === value)?.name ?? "No assignee"}
      </Text>
    </Stack>
  )
}
