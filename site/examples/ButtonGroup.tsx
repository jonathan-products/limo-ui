import { useState } from "react"
import { Button, ButtonGroup, Stack, Text } from "@limo-ui/react"

export default function Example() {
  const [zoom, setZoom] = useState(100)
  return (
    <Stack gap={2}>
      <ButtonGroup aria-label="Zoom controls">
        <Button
          variant="secondary"
          aria-label="Zoom out"
          disabled={zoom === 50}
          onClick={() => setZoom(zoom - 10)}
        >
          −
        </Button>
        <Button variant="secondary" onClick={() => setZoom(100)}>
          Reset
        </Button>
        <Button
          variant="secondary"
          aria-label="Zoom in"
          disabled={zoom === 200}
          onClick={() => setZoom(zoom + 10)}
        >
          +
        </Button>
      </ButtonGroup>
      <Text role="status" size="sm">
        Zoom {zoom}%
      </Text>
    </Stack>
  )
}
