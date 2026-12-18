import { Stack, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <Stack gap={2}>
      <Text weight="semibold">Design handoff</Text>
      <Text>New samples are ready for review.</Text>
      <Text size="sm" tone="muted">Updated 20 minutes ago</Text>
    </Stack>
  )
}
