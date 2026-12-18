import { useEffect, useRef } from "react"
import { createContourWall, paintContourWall, type ContourCursor } from "./contour-wall"

type Point = { x: number; y: number }

function moveCursor(
  cursor: ContourCursor | null,
  target: Point | null,
  delta: number,
): ContourCursor | null {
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

function mountWave(canvas: HTMLCanvasElement, intro: HTMLElement) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let ctx: CanvasRenderingContext2D | null = null
  let scene: ReturnType<typeof createContourWall> | null = null
  let width = 0
  let height = 0
  let inView = false
  let elapsed = 0
  let previousTime: number | undefined
  let frame: number | undefined
  let target: Point | null = null
  let cursor: ContourCursor | null = null

  function paint() {
    if (!ctx || !scene) return
    if (reduceMotion.matches) paintContourWall(ctx, scene, 0, null)
    else paintContourWall(ctx, scene, elapsed, cursor)
  }

  function step(now: number) {
    frame = undefined
    const delta = previousTime === undefined ? 0 : Math.min(50, now - previousTime)
    previousTime = now
    elapsed += delta
    cursor = moveCursor(cursor, target, delta)
    paint()
    updateAnimation()
  }

  function updateAnimation() {
    if (inView && scene && !reduceMotion.matches && !document.hidden) {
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
    scene = width && height ? createContourWall(width, height) : null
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
