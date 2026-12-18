import { useState } from "react"
import { SlideToConfirm, Stack, Text } from "@limo-ui/react"

export default function Example() {
  const [count, setCount] = useState(0)
  return (
    <Stack gap={2} style={{ width: "100%" }}>
      <SlideToConfirm
        confirmTitle="Archive this sample?"
        confirmLabel="Archive"
        onConfirm={() => setCount((value) => value + 1)}
      >
        Slide to archive
      </SlideToConfirm>
      <Text role="status" size="sm" tone="muted">
        {count ? `Samples archived: ${count}` : "Sample: Sprint notes"}
      </Text>
    </Stack>
  )
}
