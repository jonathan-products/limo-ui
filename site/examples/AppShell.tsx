import { AppShell, Heading, MobileTabBar, Sidebar, Text } from "@limo-ui/react"

const links = [
  { id: "library", label: "Library", href: "#/components", current: true },
  { id: "docs", label: "Docs", href: "#/docs" },
]

export default function Example() {
  return (
    <AppShell
      contentAs="section"
      header={<Text weight="semibold">Studio</Text>}
      navigation={<Sidebar label="Studio navigation" sections={[{ links }]} />}
      mobileNavigation={<MobileTabBar label="Studio shortcuts" items={links} />}
    >
      <Heading level={3} size="sm">
        Library
      </Heading>
      <Text size="sm" tone="muted">
        Browse building blocks for the studio.
      </Text>
    </AppShell>
  )
}
