import { Carousel } from "@limo-ui/react"

const images = [
  { id: "lake", src: "./photos/lake.jpg", alt: "Boathouse on a mountain lake" },
  { id: "ina", src: "./photos/1494790108377-be9c29b29330.jpg", alt: "Portrait of Ina" },
  { id: "milo", src: "./photos/1500648767791-00dcc994a43e.jpg", alt: "Portrait of Milo" },
]

export default function Example() {
  return <Carousel label="Photo collection" images={images} />
}
