import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ColorPicker } from "@limo-ui/react"

const colors = [
  { label: "Cobalt", value: "#205fe7" },
  { label: "Teal", value: "#087c53" },
  { label: "Clay", value: "#b45a40" },
  { label: "Plum", value: "#7458a8" },
]

const en = { label: "Cover color", colors: ["Cobalt", "Teal", "Clay", "Plum"] }
const messages = {
  en,
  "zh-CN": { label: "封面颜色", colors: ["钴蓝", "蓝绿", "陶土", "梅紫"] },
} satisfies Record<LimoLocale, typeof en>

export default function ColorPickerExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <ColorPicker
      label={copy.label}
      defaultValue="#205fe7"
      colors={colors.map((color, index) => ({ ...color, label: copy.colors[index] }))}
    />
  )
}
