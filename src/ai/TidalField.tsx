"use client"
import { useEffect, useRef } from "react"
import { createField, coverFrame, portrait, type TidalMaterial } from "./tidal-renderer.js"

export type { TidalMaterial }

export type TidalFieldProps = {
  /** Wave height in percent, clamped to 0–100. */
  level?: number
  material?: TidalMaterial
  /** Hold time still. Material and wave height remain editable. */
  paused?: boolean
  /** Omit when the canvas is decorative. */
  label?: string
  /** Cover a sized container, sampling more detail in wide layouts. */
  expanded?: boolean
  className?: string
}

function start(canvas: HTMLCanvasElement) {
  const doc = canvas.ownerDocument
  const view = doc.defaultView
  const context = canvas.getContext("2d", { alpha: false })
  if (!view || !context) return
  let size = portrait
  let draw = createField(context)
  let expanded = false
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

  function resize(width: number, height: number) {
    const next = expanded ? coverFrame(width, height) : portrait
    if (stopped || next === size) return
    size = next
    canvas.width = size.width
    canvas.height = size.height
    draw = createField(context!, size)
    paint()
  }
  const resizeObserver =
    view.ResizeObserver &&
    new view.ResizeObserver(([entry]) => {
      resize(entry.contentRect.width, entry.contentRect.height)
    })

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
    update(nextLevel: number, nextMaterial: TidalMaterial, nextPaused: boolean, nextExpanded: boolean) {
      level = nextLevel
      material = nextMaterial
      paused = nextPaused
      // Coalesce slider events with the next paint while the loop is active.
      dirty = true
      if (expanded !== nextExpanded) {
        expanded = nextExpanded
        if (expanded) resizeObserver?.observe(canvas)
        else resizeObserver?.disconnect()
        resize(canvas.clientWidth, canvas.clientHeight)
      }
      if (dirty && frame === undefined) paint()
      sync()
    },
    stop() {
      stopped = true
      sync()
      observer?.disconnect()
      resizeObserver?.disconnect()
      motion?.removeEventListener("change", sync)
      doc.removeEventListener("visibilitychange", sync)
    },
  }
}

export function TidalField({
  level = 28,
  material = "light",
  paused = false,
  expanded = false,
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
    field.current?.update(Number.isFinite(level) ? level : 28, material, paused, expanded)
  }, [level, material, paused, expanded])
  return (
    <canvas
      ref={canvas}
      width={portrait.width}
      height={portrait.height}
      style={{
        display: "block",
        width: "100%",
        height: expanded ? "100%" : "auto",
        objectFit: expanded ? "cover" : undefined,
      }}
      className={className ? "limo-tidal-field " + className : "limo-tidal-field"}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    />
  )
}
