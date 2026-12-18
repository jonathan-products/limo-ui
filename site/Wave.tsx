import { useEffect, useRef } from "react"

const rows = 38
const turn = Math.PI * 2
const driftPeriod = 12000

type Point = { x: number; y: number }
type Cursor = Point & { strength: number }
type Dot = Point & { radius: number; alpha: number; driftX: number; driftY: number }

// Each row is a cross-section of the same folded sheet of dots.
function foldedDots(width: number, height: number): Dot[] {
  const cols = Math.round(width / 5)
  return Array.from({ length: rows * cols }, (_, index) => {
    const u = (index % cols) / cols
    const v = Math.floor(index / cols) / (rows - 1)
    const spread = Math.exp(-((u - 0.62) ** 2) * 8)
    const phase = 10.5 * u - v * 2.85
    const shape = Math.sin(Math.PI * u) ** 1.7
    const driftPhase = 7 * u + 3 * v
    return {
      x: u * width + (v - 0.5) * 66 * Math.sin(phase * 0.6),
      y:
        height *
        (0.57 +
          (0.04 + spread * 0.18) * Math.sin(phase) +
          0.18 * (v - 0.5) +
          0.11 * Math.cos(u * 12 + v * 3.3) -
          0.1 * u),
      radius: 0.48 + 0.54 * shape + 0.14 * Math.cos(phase),
      alpha: shape * (0.28 + 0.59 * Math.sin(v * 2.3 + 0.1)),
      driftX: shape * Math.cos(driftPhase),
      driftY: shape * Math.sin(driftPhase),
    }
  })
}

function moveCursor(cursor: Cursor | null, target: Point | null, delta: number): Cursor | null {
  if (!cursor) return target && { ...target, strength: 0 }
  const blend = 1 - Math.exp(-delta / (target ? 65 : 95))
  const strength = cursor.strength + ((target ? 1 : 0) - cursor.strength) * blend
  if (!target && strength < 0.01) return null
  const next = target ?? cursor
  return {
    x: cursor.x + (next.x - cursor.x) * blend,
    y: cursor.y + (next.y - cursor.y) * blend,
    strength,
  }
}

function drawWave(
  ctx: CanvasRenderingContext2D,
  dots: Dot[],
  width: number,
  height: number,
  elapsed: number | null,
  cursor: Cursor | null,
) {
  const angle = elapsed === null ? 0 : (elapsed * turn) / driftPeriod
  const sin = Math.sin(angle)
  const cos = elapsed === null ? 0 : Math.cos(angle)
  const radiusSquared = Math.min(112, width * 0.33) ** 2

  ctx.clearRect(0, 0, width, height)
  for (const dot of dots) {
    let x = dot.x + 7 * (dot.driftX * cos - dot.driftY * sin)
    let y = dot.y + 10 * (dot.driftY * cos + dot.driftX * sin)
    let alpha = dot.alpha
    if (cursor) {
      const dx = x - cursor.x
      const dy = y - cursor.y
      const falloff = 1 - (dx * dx + dy * dy) / radiusSquared
      if (falloff > 0) {
        const force = falloff * falloff * cursor.strength
        x += (dx * 0.46 - dy * 0.15) * force
        y += (dy * 0.46 + dx * 0.15) * force
        alpha *= 1 + force * 0.12
      }
    }
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, dot.radius, 0, turn)
    ctx.fill()
  }
}

function mountWave(canvas: HTMLCanvasElement, intro: HTMLElement) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let ctx: CanvasRenderingContext2D | null = null
  let dots: Dot[] = []
  let width = 0
  let height = 0
  let inView = false
  let elapsed = 0
  let previousTime: number | undefined
  let frame: number | undefined
  let target: Point | null = null
  let cursor: Cursor | null = null

  function paint() {
    if (ctx && dots.length)
      drawWave(ctx, dots, width, height, reduceMotion.matches ? null : elapsed, cursor)
  }

  function step(now: number) {
    frame = undefined
    const delta = previousTime === undefined ? 0 : Math.min(50, now - previousTime)
    previousTime = now
    elapsed = (elapsed + delta) % driftPeriod
    cursor = moveCursor(cursor, target, delta)
    paint()
    updateAnimation()
  }

  function updateAnimation() {
    if (inView && dots.length && !reduceMotion.matches && !document.hidden) {
      frame ??= requestAnimationFrame(step)
      return
    }
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = previousTime = undefined
    target = cursor = null
  }

  function refreshColor() {
    if (!ctx) return
    ctx.fillStyle = getComputedStyle(canvas).color
    paint()
  }

  function onMotionChange() {
    updateAnimation()
    if (reduceMotion.matches) paint()
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== "mouse" || frame === undefined) return
    const bounds = canvas.getBoundingClientRect()
    target = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
  }

  function releasePointer() {
    target = null
  }

  const resize = new ResizeObserver(([{ contentRect }]) => {
    width = contentRect.width
    height = contentRect.height
    if (width && height) ctx ??= canvas.getContext("2d")
    if (!ctx) return
    releasePointer()
    dots = width && height ? foldedDots(width, height) : []
    const scale = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    updateAnimation()
    refreshColor()
  })
  resize.observe(canvas)

  const visibility =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting
          updateAnimation()
        })
  visibility?.observe(canvas)

  const theme = new MutationObserver(refreshColor)
  theme.observe(document.documentElement, { attributeFilter: ["data-limo-theme"] })

  const events = new AbortController()
  const { signal } = events
  intro.addEventListener("pointermove", onPointerMove, { passive: true, signal })
  intro.addEventListener("pointerleave", releasePointer, { signal })
  intro.addEventListener("pointercancel", releasePointer, { signal })
  window.addEventListener("scroll", releasePointer, { passive: true, signal })
  window.addEventListener("blur", releasePointer, { signal })
  document.addEventListener("visibilitychange", updateAnimation, { signal })
  reduceMotion.addEventListener("change", onMotionChange, { signal })

  return () => {
    events.abort()
    resize.disconnect()
    visibility?.disconnect()
    theme.disconnect()
    if (frame !== undefined) cancelAnimationFrame(frame)
  }
}

export default function Wave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const intro = canvas?.parentElement
    if (canvas && intro) return mountWave(canvas, intro)
  }, [])
  return <canvas ref={ref} className="wave" aria-hidden="true" />
}
