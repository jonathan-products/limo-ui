import { useId } from "react"
import { Heading, Link, SkipLink, Stack, Text } from "@limo-ui/react"

export default function Example() {
  const targetId = useId()
  return (
    <Stack gap={3} style={{ position: "relative" }}>
      <SkipLink targetId={targetId}>Skip to example article</SkipLink>
      <Link href="#/components">Browse the catalog</Link>
      <Heading level={3} size="sm" id={targetId} tabIndex={-1}>
        Example article
      </Heading>
      <Text size="sm">Press Tab from the start of this example to reveal the skip link.</Text>
    </Stack>
  )
}
