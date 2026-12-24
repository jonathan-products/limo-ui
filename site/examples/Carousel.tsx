import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Carousel } from "@limo-ui/react"

const images = [
  { id: "lake", src: "./photos/lake.jpg", alt: "Boathouse on a mountain lake" },
  { id: "ina", src: "./photos/1494790108377-be9c29b29330.jpg", alt: "Portrait of Ina" },
  { id: "milo", src: "./photos/1500648767791-00dcc994a43e.jpg", alt: "Portrait of Milo" },
]

const en = {
  label: "Photo collection",
  alts: ["Boathouse on a mountain lake", "Portrait of Ina", "Portrait of Milo"],
}
const messages = {
  en,
  "zh-CN": { label: "照片集", alts: ["高山湖泊上的船屋", "Ina 的肖像", "Milo 的肖像"] },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Carousel
      label={copy.label}
      images={images.map((image, index) => ({ ...image, alt: copy.alts[index] }))}
    />
  )
}
