"use client"
import { useEffect, useRef } from "react"
import { createField, height, width, type TidalMaterial } from "./tidal-renderer.js"

export type { TidalMaterial }

export type TidalFieldProps = {
  /** Wave height in percent, clamped to 0–100. */
  level?: number
  material?: TidalMaterial
  /** Hold time still. Material and wave height remain editable. */
  paused?: boolean
  /** Omit when the canvas is decorative. */
  label?: string
  className?: string
}

function start(canvas: HTMLCanvasElement) {
  const doc = canvas.ownerDocument
  const view = doc.defaultView
  const context = canvas.getContext("2d", { alpha: false })
  if (!view || !context) return
  const draw = createField(context)
  const motion = view.matchMedia?.("(prefers-reduced-motion: reduce)")
  let phase = 0
  let last: number | undefined
  let frame: number | undefined
  let paused = true
  let level = 28
  let material: TidalMaterial = "light"
  let visible = !view.IntersectionObserver
  let stopped = false
  let dirty = false

  function paint() {
    dirty = false
    draw(phase, level, material)
  }

  function sync() {
    if (stopped || paused || doc.hidden || !visible || motion?.matches) {
      if (frame !== undefined) view!.cancelAnimationFrame(frame)
      frame = last = undefined
      if (dirty && !stopped) paint()
    } else if (frame === undefined) {
      frame = view!.requestAnimationFrame(tick)
    }
  }

  function tick(now: number) {
    frame = undefined
    if (last === undefined) last = now
    // Limit background work to 30 fps. Use elapsed time so the waves
    // travel at the film's rate on both high and low refresh displays.
    if (dirty || now - last >= 32) {
      phase += Math.min(100, now - last) * 0.000945
      last = now
      paint()
    }
    sync()
  }

  const observer =
    view.IntersectionObserver &&
    new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
  observer?.observe(canvas)
  doc.addEventListener("visibilitychange", sync)
  motion?.addEventListener("change", sync)

  return {
    update(nextLevel: number, nextMaterial: TidalMaterial, nextPaused: boolean) {
      level = nextLevel
      material = nextMaterial
      paused = nextPaused
      // Coalesce slider events with the next paint while the loop is active.
      dirty = true
      if (frame === undefined) paint()
      sync()
    },
    stop() {
      stopped = true
      sync()
      observer?.disconnect()
      motion?.removeEventListener("change", sync)
      doc.removeEventListener("visibilitychange", sync)
    },
  }
}

export function TidalField({
  level = 28,
  material = "light",
  paused = false,
  label,
  className,
}: TidalFieldProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<ReturnType<typeof start>>(undefined)
  useEffect(() => {
    field.current = start(canvas.current!)
    return () => field.current?.stop()
  }, [])
  useEffect(() => {
    field.current?.update(Number.isFinite(level) ? level : 28, material, paused)
  }, [level, material, paused])
  return (
    <canvas
      ref={canvas}
      width={width}
      height={height}
      style={{ display: "block", width: "100%", height: "auto" }}
      className={className ? "limo-tidal-field " + className : "limo-tidal-field"}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    />
  )
}
