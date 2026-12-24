import { useState } from "react"
import { useLimoLocale, type LimoLocale, ImageGalleryPicker } from "@limo-ui/react"

const en = {
  lake: "Boathouse on a mountain lake",
  ina: "Portrait of Ina",
  milo: "Portrait of Milo",
  choose: "Choose photos",
  selected: "{count} of 2 selected",
}
const copy = {
  en,
  "zh-CN": {
    lake: "山间湖泊上的船屋",
    ina: "Ina 的肖像",
    milo: "Milo 的肖像",
    choose: "选择照片",
    selected: "已选择 {count} / 2 张",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const images = [
  { id: "lake", src: "./photos/lake.jpg", alt: "Boathouse on a mountain lake" },
  { id: "ina", src: "./photos/1494790108377-be9c29b29330.jpg", alt: "Portrait of Ina" },
  { id: "milo", src: "./photos/1500648767791-00dcc994a43e.jpg", alt: "Portrait of Milo" },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [selected, setSelected] = useState<string[]>([])
  return (
    <div>
      <ImageGalleryPicker
        label={m.choose}
        images={images.map((image) => ({ ...image, alt: m[image.id as "lake" | "ina" | "milo"] }))}
        maxSelected={2}
        value={selected}
        onValueChange={setSelected}
      />
      <p role="status">{m.selected.replace("{count}", String(selected.length))}</p>
    </div>
  )
}
