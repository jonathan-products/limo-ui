import { Heading, Stack, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <Stack gap={2}>
      <Heading level={3} size="lg">Release notes</Heading>
      <Text tone="muted">Updates to the workspace</Text>
      <Heading level={4} size="sm">Accessibility</Heading>
    </Stack>
  )
}
