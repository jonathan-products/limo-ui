"use client"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { useEffect, useRef } from "react"

export type ThinkingOrbState = "idle" | "thinking" | "searching" | "working" | "composing"

export type ThinkingOrbProps = {
  state: ThinkingOrbState
  size?: number
  theme?: "light" | "dark"
  speed?: number
  paused?: boolean
  label?: string
  decorative?: boolean
  className?: string
}

const labels = {
  en: {
    idle: "Idle",
    thinking: "Thinking",
    searching: "Searching",
    working: "Working",
    composing: "Composing",
  },
  "zh-CN": {
    idle: "空闲",
    thinking: "思考中",
    searching: "搜索中",
    working: "处理中",
    composing: "撰写中",
  },
} satisfies Record<LimoLocale, Record<ThinkingOrbState, string>>

const profiles = {
  idle: { rotation: 0.32, tilt: 0.15, pulse: 0, scan: 0, bands: 0 },
  thinking: { rotation: 0.6, tilt: 0.36, pulse: 0.22, scan: 0, bands: 0 },
  searching: { rotation: 0.4, tilt: -0.3, pulse: 0, scan: 0.81, bands: 0 },
  working: { rotation: 1.27, tilt: 0.58, pulse: 0.06, scan: 0, bands: 0 },
  composing: { rotation: 0.48, tilt: 0, pulse: 0, scan: 0, bands: 0.64 },
}

type Profile = (typeof profiles)[ThinkingOrbState]

function blend(from: Profile, to: Profile, progress: number): Profile {
  const mix = (key: keyof Profile) => from[key] + (to[key] - from[key]) * progress
  return {
    rotation: mix("rotation"),
    tilt: mix("tilt"),
    pulse: mix("pulse"),
    scan: mix("scan"),
    bands: mix("bands"),
  }
}

function draw(
  context: CanvasRenderingContext2D,
  size: number,
  profile: Profile,
  phase: number,
  ink: string,
) {
  const inline = size < 42
  const count = inline ? 36 : 106
  const extent = size * 0.43
  const center = size / 2
  const cosTilt = Math.cos(profile.tilt)
  const sinTilt = Math.sin(profile.tilt)
  context.clearRect(0, 0, size, size)
  context.fillStyle = ink

  for (let dot = 0; dot < count; dot++) {
    const y = 1 - (2 * (dot + 0.5)) / count
    const ring = Math.sqrt(1 - y * y)
    const longitude = dot * 2.399963 + phase
    const x = Math.cos(longitude) * ring
    const z = Math.sin(longitude) * ring
    const scan = Math.exp(-18 * (x - Math.sin(phase * 2 + 0.4)) ** 2)
    const wave = Math.cos(y * 11 - phase * 4)
    const radius = extent * (1 + profile.pulse * Math.cos(y * 4 + phase * 4) * 0.45)
    const depth = (z + 1) * 0.5
    const column = x * cosTilt - y * sinTilt
    const row = (x * sinTilt + y * cosTilt) * (1 - profile.bands * 0.16 * wave)
    context.globalAlpha = Math.min(
      1,
      0.26 + depth * 0.58 + scan * profile.scan + wave * profile.bands * 0.19,
    )
    context.beginPath()
    context.arc(
      center + column * radius,
      center + row * radius,
      size * (inline ? 0.041 : 0.025) * (0.52 + depth * 0.62),
      0,
      Math.PI * 2,
    )
    context.fill()
  }
}

function startOrb(canvas: HTMLCanvasElement, size: number) {
  const context = canvas.getContext("2d")
  const doc = canvas.ownerDocument
  const view = doc.defaultView
  if (!context || !view) return undefined

  const motion = view.matchMedia?.("(prefers-reduced-motion: reduce)")
  const colors = view.matchMedia?.("(forced-colors: active)")
  const systemTheme = view.matchMedia?.("(prefers-color-scheme: dark)")
  let stopped = false
  let initialized = false
  let ink = "#000"
  let visible = !view.IntersectionObserver
  let speed = 0
  let paused = true
  let phase = 0
  let elapsed = 200
  let target = profiles.idle
  let source = target
  let current = target
  let frame: number | undefined
  let lastTime: number | undefined

  function cancel() {
    if (frame !== undefined) view!.cancelAnimationFrame(frame)
    frame = undefined
    lastTime = undefined
  }

  function schedule() {
    if (
      !stopped &&
      visible &&
      !doc.hidden &&
      !motion?.matches &&
      !paused &&
      speed > 0 &&
      frame === undefined
    ) {
      frame = view!.requestAnimationFrame(tick)
    }
  }

  function tick(now: number) {
    if (stopped) return
    frame = undefined
    const delta = lastTime === undefined ? 0 : Math.min(now - lastTime, 50)
    lastTime = now
    elapsed = Math.min(200, elapsed + delta)
    current = blend(source, target, 1 - (1 - elapsed / 200) ** 2)
    phase += (delta * current.rotation * speed) / 1000
    draw(context!, size, current, phase, ink)
    schedule()
  }

  function paint() {
    const pixels = Math.round(size * Math.min(2, view!.devicePixelRatio || 1))
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels
      canvas.height = pixels
    }
    const scale = pixels / size
    context!.setTransform(scale, 0, 0, scale, 0, 0)
    ink = colors?.matches ? view!.getComputedStyle(canvas).color : "#000"
    draw(context!, size, current, motion?.matches ? 0 : phase, ink)
    canvas.dataset.painted = ""
  }

  function sync() {
    cancel()
    if (motion?.matches || paused || speed === 0) {
      current = target
      source = target
      elapsed = 200
    }
    paint()
    schedule()
  }

  const observer =
    view.IntersectionObserver &&
    new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
      else cancel()
    })
  observer?.observe(canvas)
  const visibility = () => (doc.hidden ? cancel() : schedule())
  doc.addEventListener("visibilitychange", visibility)
  motion?.addEventListener("change", sync)
  colors?.addEventListener("change", paint)
  systemTheme?.addEventListener("change", paint)
  view.addEventListener("resize", paint)
  return {
    update(state: ThinkingOrbState, nextSpeed: number, nextPaused: boolean) {
      const next = profiles[state]
      if (next !== target) {
        source = current
        target = next
        elapsed = initialized ? 0 : 200
        if (elapsed === 200) current = target
      }
      initialized = true
      speed = nextSpeed
      paused = nextPaused
      sync()
    },
    stop() {
      stopped = true
      observer?.disconnect()
      cancel()
      doc.removeEventListener("visibilitychange", visibility)
      motion?.removeEventListener("change", sync)
      colors?.removeEventListener("change", paint)
      systemTheme?.removeEventListener("change", paint)
      view.removeEventListener("resize", paint)
    },
  }
}

export function ThinkingOrb({
  state,
  size = 64,
  speed = 1,
  theme,
  paused = false,
  label,
  decorative = false,
  className,
}: ThinkingOrbProps) {
  const { locale } = useLimoLocale()
  const phaseState = Object.hasOwn(profiles, state) ? state : "idle"
  const extent = Number.isFinite(size) ? Math.max(12, Math.min(256, size)) : 64
  const rate = Number.isFinite(speed) ? Math.max(0, Math.min(4, speed)) : 1
  const canvas = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof startOrb>>(undefined)
  useEffect(() => {
    renderer.current = startOrb(canvas.current!, extent)
    return () => renderer.current?.stop()
  }, [extent])
  useEffect(() => {
    renderer.current?.update(phaseState, rate, paused)
  }, [phaseState, rate, paused, extent])

  return (
    <span
      className={className ? "limo-thinking-orb " + className : "limo-thinking-orb"}
      style={{ inlineSize: extent, blockSize: extent }}
      data-theme={theme}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? labels[locale][phaseState])}
      aria-hidden={decorative || undefined}
    >
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  )
}
