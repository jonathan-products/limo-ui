import { useState } from "react"
import { useLimoLocale, type LimoLocale, ImageCropper, type ImageCrop } from "@limo-ui/react"

const en = {
  alt: "Boathouse on a mountain lake",
  at: "px at",
}
const copy = {
  en,
  "zh-CN": {
    alt: "山间湖泊上的船屋",
    at: "像素，位置",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [crop, setCrop] = useState<ImageCrop>()
  return (
    <div>
      <ImageCropper src="./photos/lake.jpg" alt={m.alt} aspect={1.5} onCrop={setCrop} />
      {crop && (
        <output>
          {crop.width} × {crop.height} {m.at} {crop.x}, {crop.y}
        </output>
      )}
    </div>
  )
}
