import { Card, Container, Heading, Text, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  title: "Workspace",
  description: "Everything the team is working on this week.",
}
const messages = {
  en,
  "zh-CN": {
    title: "工作区",
    description: "团队本周的所有工作。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Container size="sm">
      <Card>
        <Heading level={3} size="sm">
          {copy.title}
        </Heading>
        <Text size="sm" tone="muted">
          {copy.description}
        </Text>
      </Card>
    </Container>
  )
}
