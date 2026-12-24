import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Button, PixelReveal } from "@limo-ui/react"
import { useEffect, useState } from "react"

const en = {
  "Still water framed by rocks": "Still water framed by rocks",
  "A woman smiling outdoors": "A woman smiling outdoors",
  Regenerate: "Regenerate",
  "Simulate error": "Simulate error",
  "Image unavailable": "Image unavailable",
  "Generating image": "Generating image",
}
const copy = {
  en,
  "zh-CN": {
    "Still water framed by rocks": "岩石环绕的静水",
    "A woman smiling outdoors": "户外微笑的女士",
    Regenerate: "重新生成",
    "Simulate error": "模拟错误",
    "Image unavailable": "图片不可用",
    "Generating image": "正在生成图片",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function PixelRevealExample() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const images = [
    { src: "./photos/lake.jpg", alt: t("Still water framed by rocks") },
    { src: "./photos/1494790108377-be9c29b29330.jpg", alt: t("A woman smiling outdoors") },
  ]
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
        labels={{ generating: t("Generating image"), error: t("Image unavailable") }}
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
          {t("Regenerate")}
        </Button>
        <Button variant="ghost" onClick={() => setStatus("error")}>
          {t("Simulate error")}
        </Button>
      </div>
    </div>
  )
}
