import { Button, PixelReveal, Slider, TidalField, type TidalMaterial } from "@limo-ui/react"
import { Pause, Play, RotateCcw, SwatchBook, Waves } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { Words } from "./copy"

type PosterProps = {
  scene: "develop" | "edit" | "present" | "finish"
  t: Words
  level: number
  setLevel: (level: number) => void
  material: TidalMaterial
  paused: boolean
  reduced: boolean
  toggle: () => void
  caption: string
  textures: readonly File[]
  image: string
  change: () => void
  present: () => void
  restart: () => void
}

function Texture({ file }: { file: File }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img className="tide-texture" src={url} alt="" />
}

function Letters({ caption }: { caption: string }) {
  return (
    <div className="tide-letters" dir="ltr">
      <div className="tide-issue">
        <img src="./limo.svg" alt="" />
        Motion Studies<span>№ 01</span>
      </div>
      <div className="tide-type" aria-hidden="true">
        {Array.from("Tide", (letter, i) => (
          <span key={letter} style={{ animationDelay: i * 65 + "ms" }}>
            {letter}
          </span>
        ))}
        <sup>✳</sup>
      </div>
      <div className="tide-base">
        <b dir="auto" title={caption}>
          {caption}
        </b>
        <svg viewBox="0 0 127 50" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => {
            const h = 7 + 10 * (0.5 + 0.5 * Math.cos(i * 0.55))
            return (
              <path
                key={i}
                d={`M${2 + 4 * i} ${25 - h}v${h * 2}`}
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                style={{ animationDelay: -i * 85 + "ms" }}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}

// Develop a snapshot from the same field, including in the single-file offline build.
function Exposure({ name }: { name: string }) {
  const layer = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let url: string | undefined
    let active = true
    const timer = setTimeout(() => {
      const canvas = layer.current?.parentElement?.querySelector<HTMLCanvasElement>(".limo-tidal-field")
      canvas?.toBlob((blob) => {
        if (!active || !blob) return
        url = URL.createObjectURL(blob)
        setSrc(url)
      })
    }, 2130)
    return () => {
      active = false
      clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [])
  return (
    <div ref={layer} className="tide-exposure">
      <PixelReveal
        src={src}
        alt={name}
        aspectRatio={0.75}
        pixelSize={14}
        resolve="sweep"
        status={src ? "ready" : "generating"}
      />
    </div>
  )
}

export function Poster({
  scene,
  t,
  level,
  setLevel,
  material,
  paused,
  reduced,
  toggle,
  caption,
  textures,
  image,
  change,
  present,
  restart,
}: PosterProps) {
  const finale = scene === "present"
  const [dragging, setDragging] = useState(false)
  const ended = scene === "finish"
  return (
    <>
      {!ended && (
        <div className="tide-editor" data-material={material} data-paused={paused} data-drag={dragging}>
          <div className="tide-print" style={finale ? { maskImage: "url(./limo.svg)" } : undefined}>
            <div
              className="tide-art"
              style={{ backgroundImage: "url(" + image + ")" }}
              role="img"
              aria-label={t.art + " · " + t[material] + " · " + level + "%"}
            >
              <TidalField expanded={finale} material={material} level={level} paused={!finale && paused} />
              {textures.map((file, index) => (
                <Texture key={index} file={file} />
              ))}
              {scene === "develop" ? <Exposure name={t.art} /> : <Letters caption={caption} />}
            </div>
          </div>
          {scene === "edit" && (
            <div className="tide-settings">
              <div
                className="tide-control"
                onPointerDown={(event) => {
                  if ((event.target as Element).closest(".limo-slider")) setDragging(true)
                }}
                onLostPointerCapture={() => setDragging(false)}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
              >
                <div className="tide-readout">
                  <Waves size={21} />
                  {t.level}
                  <strong>{level}%</strong>
                </div>
                <Slider
                  aria-label={t.level}
                  value={level}
                  step={1}
                  onValueChange={setLevel}
                  onValueCommitted={() => setDragging(false)}
                />
              </div>
              <div className="tide-actions">
                <Button onClick={change} variant="ghost">
                  <SwatchBook size={16} />
                  {t.material}
                </Button>
                {!reduced && (
                  <Button
                    onClick={toggle}
                    variant="secondary"
                    iconOnly
                    aria-label={paused ? t.play : t.pause}
                  >
                    {paused ? <Play size={16} /> : <Pause size={16} />}
                  </Button>
                )}
                <Button onClick={present}>
                  <Play size={15} fill="currentColor" />
                  {t.present}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
      {scene === "develop" && (
        <span className="tide-sr" role="status">
          {t.generating}
        </span>
      )}
      {ended && (
        <div className="tide-end">
          <div className="tide-brand">
            <img alt="" src="./limo.svg" />
            <span>Limo UI</span>
          </div>
          <p>{t.tag}</p>
          <a href="https://limoui.com/">limoui.com</a>
          <div className="tide-actions">
            <Button variant="secondary" onClick={change}>
              {t.back}
            </Button>
            <Button className="tide-restart" onClick={restart}>
              <RotateCcw size={16} />
              {t.replay}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
