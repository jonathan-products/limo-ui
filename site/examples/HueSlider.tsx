import { useState } from "react"
import { Button, ColorArea, HueSlider } from "@limo-ui/react"

const initialHue = 217

export default function HueSliderExample() {
  const [hue, setHue] = useState(initialHue)

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-4)", width: "min(100%, 20rem)" }}
      onSubmit={(event) => event.preventDefault()}
      onReset={({ currentTarget, nativeEvent }) => {
        setTimeout(() => {
          if (nativeEvent.defaultPrevented || !currentTarget.isConnected) return
          setHue(Number(new FormData(currentTarget).get("hue")))
        }, 0)
      }}
    >
      <HueSlider label="Hue" name="hue" defaultValue={initialHue} onValueChange={setHue} />
      <ColorArea label="Cover color" hue={hue} defaultValue={{ saturation: 100, brightness: 100 }} />
      <div>
        <Button type="reset" variant="secondary">
          Reset hue
        </Button>
      </div>
    </form>
  )
}
