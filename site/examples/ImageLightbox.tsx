import { useLimoLocale, type LimoLocale, Button, ImageLightbox } from "@limo-ui/react"

const en = {
  lake: "Boathouse on a mountain lake",
  ina: "Portrait of Ina",
  milo: "Portrait of Milo",
  view: "View photos",
  title: "Photo collection",
}
const copy = {
  en,
  "zh-CN": {
    lake: "山间湖泊上的船屋",
    ina: "Ina 的肖像",
    milo: "Milo 的肖像",
    view: "查看照片",
    title: "照片集",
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
  return (
    <ImageLightbox
      trigger={<Button variant="secondary">{m.view}</Button>}
      title={m.title}
      images={images.map((image) => ({ ...image, alt: m[image.id as "lake" | "ina" | "milo"] }))}
    />
  )
}
