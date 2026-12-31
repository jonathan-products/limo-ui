import { useState } from "react"
import {
  Button,
  Slider,
  TidalField,
  useLimoLocale,
  type LimoLocale,
  type TidalMaterial,
} from "@limo-ui/react"

const en = {
  label: "Moving waves",
  level: "Wave height",
  ink: "Ink",
  light: "Light",
  film: "Film",
  pause: "Pause",
  resume: "Resume",
}
const words = {
  en,
  "zh-CN": {
    label: "动态海浪",
    level: "浪高",
    ink: "水墨",
    light: "流光",
    film: "胶片",
    pause: "暂停",
    resume: "继续",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function TidalFieldExample() {
  const { locale } = useLimoLocale()
  const text = words[locale]
  const [level, setLevel] = useState(28)
  const [paused, setPaused] = useState(false)
  const [material, setMaterial] = useState<TidalMaterial>("light")
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)", maxWidth: 320, margin: "auto" }}>
      <div style={{ aspectRatio: "3 / 4", overflow: "hidden", borderRadius: "var(--limo-radius-lg)" }}>
        <TidalField label={text.label} level={level} material={material} paused={paused} />
      </div>
      <Slider
        value={level}
        onValueChange={setLevel}
        aria-label={text.level}
        label={text.level + " · " + level + "%"}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-1)" }}>
        {(["ink", "light", "film"] as const).map((id) => (
          <Button
            key={id}
            size="sm"
            aria-pressed={material === id}
            variant={material === id ? "primary" : "secondary"}
            onClick={() => setMaterial(id)}
          >
            {text[id]}
          </Button>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setPaused(!paused)}>
          {paused ? text.resume : text.pause}
        </Button>
      </div>
    </div>
  )
}
