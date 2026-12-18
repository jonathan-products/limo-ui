import { useState } from "react"
import { ColorArea, HueSlider } from "@limo-ui/react"

export default function HueSliderExample() {
  const [hue, setHue] = useState(217)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", width: "min(100%, 20rem)" }}>
      <HueSlider label="Hue" value={hue} onValueChange={setHue} />
      <ColorArea label="Cover color" hue={hue} defaultValue={{ saturation: 100, brightness: 100 }} />
    </div>
  )
}
