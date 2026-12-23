import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useId } from "react"
import { Heading, Link, SkipLink, Stack, Text } from "@limo-ui/react"

const en = {
  "Skip to example article": "Skip to example article",
  "Browse the catalog": "Browse the catalog",
  "Example article": "Example article",
  "Press Tab from the start of this example to reveal the skip link.":
    "Press Tab from the start of this example to reveal the skip link.",
}
const copy = {
  en,
  "zh-CN": {
    "Skip to example article": "跳至示例文章",
    "Browse the catalog": "浏览组件目录",
    "Example article": "示例文章",
    "Press Tab from the start of this example to reveal the skip link.":
      "从示例开始按 Tab 键，即可显示跳转链接。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const targetId = useId()
  return (
    <Stack gap={3} style={{ position: "relative" }}>
      <SkipLink targetId={targetId}>{t("Skip to example article")}</SkipLink>
      <Link href="#/components">{t("Browse the catalog")}</Link>
      <Heading level={3} size="sm" id={targetId} tabIndex={-1}>
        {t("Example article")}
      </Heading>
      <Text size="sm">{t("Press Tab from the start of this example to reveal the skip link.")}</Text>
    </Stack>
  )
}
