import { Badge, Stack, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <Stack gap={2}>
      <Text weight="semibold">Reviewers</Text>
      <Stack direction="row" align="center" gap={1} wrap>
        <Badge>Mira Chen</Badge><Badge>Jon Torres</Badge><Badge>Sam Patel</Badge>
      </Stack>
    </Stack>
  )
}
