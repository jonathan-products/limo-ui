import { Button, ColorField, Stack } from "@limo-ui/react"
import { useState } from "react"

export default function Example() {
  const [saved, setSaved] = useState("")

  return (
    <form
      aria-label="Theme settings"
      onSubmit={(event) => {
        event.preventDefault()
        const accent = new FormData(event.currentTarget).get("accent")
        if (typeof accent === "string") setSaved(accent)
      }}
      onReset={() => setSaved("")}
    >
      <Stack gap={3}>
        <ColorField
          label="Accent color"
          description="Used for links in your workspace."
          name="accent"
          defaultValue="#275b92"
          required
        />
        <Stack direction="row" gap={2} wrap>
          <Button type="submit">Save color</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </Stack>
        {saved && <output aria-live="polite">Saved {saved}</output>}
      </Stack>
    </form>
  )
}
