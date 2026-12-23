import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Slider } from "@limo-ui/react"

const en = { "Volume · ": "Volume · " }
const copy = { en, "zh-CN": { "Volume · ": "音量 · " } } satisfies Record<
  LimoLocale,
  Record<keyof typeof en, string>
>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [value, setValue] = useState(65)
  return (
    <Slider value={value} min={0} max={100} label={t("Volume · ") + value + "%"} onValueChange={setValue} />
  )
}
