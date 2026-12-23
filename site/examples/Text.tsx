import { useLimoLocale, type LimoLocale, Stack, Text } from "@limo-ui/react"

const en = {
  "Design handoff": "Design handoff",
  "New samples are ready for review.": "New samples are ready for review.",
  "Updated 20 minutes ago": "Updated 20 minutes ago",
}
const copy = {
  en,
  "zh-CN": {
    "Design handoff": "设计交接",
    "New samples are ready for review.": "新示例已准备好审查。",
    "Updated 20 minutes ago": "20 分钟前更新",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <Stack gap={2}>
      <Text weight="semibold">{t("Design handoff")}</Text>
      <Text>{t("New samples are ready for review.")}</Text>
      <Text size="sm" tone="muted">
        {t("Updated 20 minutes ago")}
      </Text>
    </Stack>
  )
}
