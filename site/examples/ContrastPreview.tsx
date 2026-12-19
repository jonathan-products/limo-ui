import { useState } from "react"
import { ColorField, ContrastPreview, Stack } from "@limo-ui/react"

export default function Example() {
  const [foreground, setForeground] = useState<string | null>("#254b66")
  const [background, setBackground] = useState<string | null>("#edf5fa")

  return (
    <Stack gap={3} style={{ inlineSize: "min(100%, 42rem)" }}>
      <ColorField label="Text color" value={foreground} onValueChange={setForeground} />
      <ColorField label="Background color" value={background} onValueChange={setBackground} />
      <ContrastPreview foreground={foreground} background={background} />
    </Stack>
  )
}
