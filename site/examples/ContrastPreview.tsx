import { useState } from "react"
import { ColorField, ContrastPreview, Stack, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  foreground: "Text color",
  background: "Background color",
}
const messages = {
  en,
  "zh-CN": {
    foreground: "文字颜色",
    background: "背景颜色",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [foreground, setForeground] = useState<string | null>("#254b66")
  const [background, setBackground] = useState<string | null>("#edf5fa")

  return (
    <Stack gap={3} style={{ inlineSize: "min(100%, 42rem)" }}>
      <ColorField label={copy.foreground} value={foreground} onValueChange={setForeground} />
      <ColorField label={copy.background} value={background} onValueChange={setBackground} />
      <ContrastPreview foreground={foreground} background={background} />
    </Stack>
  )
}
