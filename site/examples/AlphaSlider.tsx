import { useState } from "react"
import { AlphaSlider, Button } from "@limo-ui/react"

const initial = 60
const color = "#2563eb"

export default function AlphaSliderExample() {
  const [opacity, setOpacity] = useState(initial)

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-4)", width: "min(100%, 20rem)" }}
      onSubmit={(event) => event.preventDefault()}
      onReset={({ currentTarget, nativeEvent }) => {
        setTimeout(() => {
          if (nativeEvent.defaultPrevented || !currentTarget.isConnected) return
          setOpacity(Number(new FormData(currentTarget).get("opacity")))
        }, 0)
      }}
    >
      <AlphaSlider
        label="Opacity"
        color={color}
        name="opacity"
        defaultValue={initial}
        onValueChange={setOpacity}
      />
      <div
        role="img"
        aria-label={`Blue overlay at ${opacity}% opacity`}
        style={{
          border: "1px solid var(--limo-control-border)",
          borderRadius: "var(--limo-radius-md)",
          overflow: "hidden",
          background: "linear-gradient(to right, var(--limo-white) 50%, var(--limo-gray-850) 50%)",
        }}
      >
        <div style={{ background: color, minBlockSize: "4rem", opacity: opacity / 100 }} />
      </div>
      <div>
        <Button type="reset" variant="secondary">
          Reset opacity
        </Button>
      </div>
    </form>
  )
}
