import { useState } from "react"
import { Button, ColorArea, HueSlider, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const initialHue = 217

const en = {
  saturation: "Saturation",
  brightness: "Brightness",

  hue: "Hue",
  cover: "Cover color",
  reset: "Reset hue",
}
const messages = {
  en,
  "zh-CN": {
    saturation: "饱和度",
    brightness: "亮度",

    hue: "色相",
    cover: "封面颜色",
    reset: "重置色相",
  },
} satisfies Record<LimoLocale, typeof en>

export default function HueSliderExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
      <HueSlider label={copy.hue} name="hue" defaultValue={initialHue} onValueChange={setHue} />
      <ColorArea
        label={copy.cover}
        saturationLabel={copy.saturation}
        brightnessLabel={copy.brightness}
        hue={hue}
        defaultValue={{ saturation: 100, brightness: 100 }}
      />
      <div>
        <Button type="reset" variant="secondary">
          {copy.reset}
        </Button>
      </div>
    </form>
  )
}
