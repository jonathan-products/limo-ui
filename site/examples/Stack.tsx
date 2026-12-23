import { useLimoLocale, type LimoLocale, Badge, Stack, Text } from "@limo-ui/react"

const en = {
  Reviewers: "Reviewers",
}
const copy = {
  en,
  "zh-CN": {
    Reviewers: "审查人员",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <Stack gap={2}>
      <Text weight="semibold">{t("Reviewers")}</Text>
      <Stack direction="row" align="center" gap={1} wrap>
        <Badge>Mira Chen</Badge>
        <Badge>Jon Torres</Badge>
        <Badge>Sam Patel</Badge>
      </Stack>
    </Stack>
  )
}
