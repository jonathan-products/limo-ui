import { Button, PixelReveal } from "@limo-ui/react"
import { useEffect, useState } from "react"

const images = [
  { src: "./photos/lake.jpg", alt: "Still water framed by rocks" },
  { src: "./photos/1494790108377-be9c29b29330.jpg", alt: "A woman smiling outdoors" },
]

export default function PixelRevealExample() {
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState<"generating" | "ready" | "error">("ready")
  const [request, setRequest] = useState(0)
  useEffect(() => {
    if (status !== "generating") return
    const timer = setTimeout(() => {
      setIndex((current) => (current + 1) % images.length)
      setStatus("ready")
    }, 900)
    return () => clearTimeout(timer)
  }, [request, status])

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      <PixelReveal
        src={images[index].src}
        alt={images[index].alt}
        status={status}
        resolve={index === 0 ? "dissolve" : "sweep"}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button
          variant="secondary"
          onClick={() => {
            setRequest((current) => current + 1)
            setStatus("generating")
          }}
        >
          Regenerate
        </Button>
        <Button variant="ghost" onClick={() => setStatus("error")}>
          Simulate error
        </Button>
      </div>
    </div>
  )
}
