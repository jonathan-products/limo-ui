import { Button, GeneratedImageReveal, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useEffect, useState } from "react"

const en = {
  loading: "Generating image",
  error: "Image unavailable",

  alt: "Still water framed by rocks",
  replay: "Replay reveal",
}
const messages = {
  en,
  "zh-CN": {
    loading: "正在生成图片",
    error: "图片不可用",

    alt: "岩石环绕的平静湖水",
    replay: "重播呈现",
  },
} satisfies Record<LimoLocale, typeof en>

export default function GeneratedImageRevealExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [generating, setGenerating] = useState(false)
  useEffect(() => {
    if (!generating) return
    const timer = setTimeout(() => setGenerating(false), 800)
    return () => clearTimeout(timer)
  }, [generating])

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <GeneratedImageReveal
        alt={copy.alt}
        loadingLabel={copy.loading}
        errorLabel={copy.error}
        status={generating ? "generating" : "ready"}
        src="./photos/lake.jpg"
        aspectRatio={4 / 3}
      />
      <Button variant="secondary" onClick={() => setGenerating(true)} disabled={generating}>
        {copy.replay}
      </Button>
    </div>
  )
}
