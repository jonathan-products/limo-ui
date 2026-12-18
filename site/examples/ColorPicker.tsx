import { ColorPicker } from "@limo-ui/react"

const colors = [
  { label: "Cobalt", value: "#205fe7" },
  { label: "Teal", value: "#087c53" },
  { label: "Clay", value: "#b45a40" },
  { label: "Plum", value: "#7458a8" },
]

export default function ColorPickerExample() {
  return <ColorPicker label="Cover color" defaultValue="#205fe7" colors={colors} />
}
