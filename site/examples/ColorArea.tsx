import { ColorArea } from "@limo-ui/react"

export default function ColorAreaExample() {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <ColorArea label="Cover color" hue={217} defaultValue={{ saturation: 65, brightness: 83 }} />
    </div>
  )
}
