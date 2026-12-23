import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Button, ButtonGroup, Stack, Text } from "@limo-ui/react"

const en = { controls: "Zoom controls", out: "Zoom out", reset: "Reset", in: "Zoom in", zoom: "Zoom" }
const messages = {
  en,
  "zh-CN": { controls: "缩放控件", out: "缩小", reset: "重置", in: "放大", zoom: "缩放" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [zoom, setZoom] = useState(100)
  return (
    <Stack gap={2}>
      <ButtonGroup aria-label={copy.controls}>
        <Button
          variant="secondary"
          aria-label={copy.out}
          disabled={zoom === 50}
          onClick={() => setZoom(zoom - 10)}
        >
          −
        </Button>
        <Button variant="secondary" onClick={() => setZoom(100)}>
          {copy.reset}
        </Button>
        <Button
          variant="secondary"
          aria-label={copy.in}
          disabled={zoom === 200}
          onClick={() => setZoom(zoom + 10)}
        >
          +
        </Button>
      </ButtonGroup>
      <Text role="status" size="sm">
        {copy.zoom} {zoom}%
      </Text>
    </Stack>
  )
}
