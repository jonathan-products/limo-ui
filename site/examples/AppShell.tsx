import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { AppShell, Heading, MobileTabBar, Sidebar, Text } from "@limo-ui/react"

const links = [
  { id: "library", label: "Library", href: "#/components", current: true },
  { id: "docs", label: "Docs", href: "#/docs" },
]

const en = {
  library: "Library",
  docs: "Docs",
  nav: "Studio navigation",
  shortcuts: "Studio shortcuts",
  studio: "Studio",
  browse: "Browse building blocks for the studio.",
  skip: "Skip to content",
}
const messages = {
  en,
  "zh-CN": {
    library: "组件库",
    docs: "文档",
    nav: "Studio 导航",
    shortcuts: "Studio 快捷方式",
    studio: "Studio",
    browse: "浏览用于构建 Studio 的基础组件。",
    skip: "跳至内容",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const localized = links.map((link) => ({
    ...link,
    label: link.id === "library" ? copy.library : copy.docs,
  }))
  return (
    <AppShell
      contentAs="section"
      skipLabel={copy.skip}
      header={<Text weight="semibold">{copy.studio}</Text>}
      navigation={<Sidebar label={copy.nav} sections={[{ links: localized }]} />}
      mobileNavigation={<MobileTabBar label={copy.shortcuts} items={localized} />}
    >
      <Heading level={3} size="sm">
        {copy.library}
      </Heading>
      <Text size="sm" tone="muted">
        {copy.browse}
      </Text>
    </AppShell>
  )
}
