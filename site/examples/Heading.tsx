import { Heading, Stack, Text, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  release: "Release notes",
  updates: "Updates to the workspace",
  accessibility: "Accessibility",
}
const messages = {
  en,
  "zh-CN": {
    release: "发布说明",
    updates: "工作区更新",
    accessibility: "无障碍",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Stack gap={2}>
      <Heading level={3} size="lg">
        {copy.release}
      </Heading>
      <Text tone="muted">{copy.updates}</Text>
      <Heading level={4} size="sm">
        {copy.accessibility}
      </Heading>
    </Stack>
  )
}
