import { useState } from "react"
import { Stack, Text, Toolbar, ToolbarButton } from "@limo-ui/react"

const colors = ["Natural", "Warm", "Cool"]

export default function Example() {
  const [color, setColor] = useState("Natural")
  return (
    <Stack gap={2}>
      <Toolbar aria-label="Image treatment">
        {colors.map((item) => (
          <ToolbarButton
            key={item}
            size="sm"
            variant={item === color ? "secondary" : "ghost"}
            aria-pressed={item === color}
            onClick={() => setColor(item)}
          >
            {item}
          </ToolbarButton>
        ))}
      </Toolbar>
      <Text role="status" size="sm" tone="muted">
        {color} treatment
      </Text>
    </Stack>
  )
}
