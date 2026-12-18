import { GeneratedImageGallery } from "@limo-ui/react"

const images = [
  { id: "landscape", title: "Landscape", alt: "Still water framed by rocks", src: "./photos/lake.jpg" },
  {
    id: "portrait",
    title: "Portrait",
    alt: "A person smiling outdoors",
    src: "./photos/1494790108377-be9c29b29330.jpg",
  },
]

export default function GeneratedImageGalleryExample() {
  return <GeneratedImageGallery label="Local sample images" images={images} />
}
