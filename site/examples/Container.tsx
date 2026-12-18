import { Card, Container, Heading, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <Container size="sm">
      <Card>
        <Heading level={3} size="sm">Workspace</Heading>
        <Text size="sm" tone="muted">Everything the team is working on this week.</Text>
      </Card>
    </Container>
  )
}
