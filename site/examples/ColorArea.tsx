import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ColorArea } from "@limo-ui/react"

const en = { label: "Cover color", saturation: "Saturation", brightness: "Brightness" }
const messages = {
  en,
  "zh-CN": { label: "封面颜色", saturation: "饱和度", brightness: "亮度" },
} satisfies Record<LimoLocale, typeof en>

export default function ColorAreaExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <ColorArea
        label={copy.label}
        saturationLabel={copy.saturation}
        brightnessLabel={copy.brightness}
        hue={217}
        defaultValue={{ saturation: 65, brightness: 83 }}
      />
    </div>
  )
}
