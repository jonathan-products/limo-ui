"use client"

import { clsx } from "clsx"
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { effectRadius, useEffectBounds } from "../effects/radius.js"
import type { VoiceState } from "./voice.js"

export type VoiceAuraState = VoiceState | "muted"

export interface VoiceAuraProps {
  children: ReactNode
  state: VoiceAuraState
  /** A normalized value, or a getter called while visible in a listening/speaking state. */
  level?: number | (() => number)
  active?: boolean
  placement?: "bottom" | "edge"
  intensity?: number
  radius?: string | number
  palette?: "state" | "accent" | "neutral"
  className?: string
}

function clamp(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

type AuraInput = { level: NonNullable<VoiceAuraProps["level"]>; active: boolean; reactive: boolean }

function observeAura(layer: HTMLSpanElement) {
  const doc = layer.ownerDocument
  const win = doc.defaultView
  if (!win) return
  const view = win
  const property = "--limo-aura-level"
  const reduce = view.matchMedia?.("(prefers-reduced-motion: reduce)")
  let input: AuraInput = { level: 0, active: false, reactive: false }
  let disposed = false
  let generation = 0
  let visible = typeof view.IntersectionObserver !== "function"
  let frame: number | undefined
  let current = clamp(Number(layer.style.getPropertyValue(property)))
  let last: number | undefined

  function cancel() {
    generation += 1
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    frame = undefined
    last = undefined
  }

  function write(value: number) {
    if (current === value) return
    current = value
    layer.style.setProperty(property, String(value))
  }

  function present() {
    return !disposed && input.active && !doc.hidden && visible && layer.isConnected
  }

  function canSample(expected: number) {
    return generation === expected && present() && input.reactive
  }

  function schedule() {
    const expected = generation
    frame = view.requestAnimationFrame((time) => sample(time, expected))
  }

  function sample(now: number, expected: number) {
    if (!canSample(expected)) return
    frame = undefined
    const level = input.level
    const next = clamp(typeof level === "function" ? level() : level)
    // A host getter can synchronously hide or remove this component.
    if (!canSample(expected)) return
    const elapsed = last === undefined ? 16 : Math.max(0, Math.min(now - last, 64))
    last = now
    const rest = Math.abs(current - next) < 0.002
    const smoothing = next > current ? 65 : 170
    if (reduce?.matches) write(Math.round(next * 4) / 4)
    else if (rest) write(next)
    else write(current + (next - current) * (1 - Math.exp(-elapsed / smoothing)))
    if (typeof level === "function" || (!reduce?.matches && !rest)) {
      schedule()
    }
  }

  function sync() {
    if (disposed) return
    cancel()
    const isPresent = present()
    layer.dataset.suspended = String(!isPresent)
    if (!input.reactive) write(0)
    else if (isPresent) {
      if (typeof input.level === "function") schedule()
      else sample(view.performance.now(), generation)
    }
  }

  const observer =
    typeof view.IntersectionObserver === "function"
      ? new view.IntersectionObserver(([entry]) => {
          if (!entry) return
          visible = entry.isIntersecting
          sync()
        })
      : undefined
  if (layer.parentElement) observer?.observe(layer.parentElement)
  doc.addEventListener("visibilitychange", sync)
  const modernMotionListener = typeof reduce?.addEventListener === "function"
  if (modernMotionListener) reduce?.addEventListener("change", sync)
  else reduce?.addListener?.(sync)
  return {
    update(next: AuraInput) {
      const changedState = next.active !== input.active || next.reactive !== input.reactive
      input = next
      if (changedState || frame === undefined) sync()
    },
    dispose() {
      disposed = true
      cancel()
      observer?.disconnect()
      doc.removeEventListener("visibilitychange", sync)
      if (modernMotionListener) reduce?.removeEventListener("change", sync)
      else reduce?.removeListener?.(sync)
    },
  }
}

export function VoiceAura({
  children,
  state,
  level = 0,
  active = true,
  placement = "bottom",
  intensity = 0.8,
  radius,
  palette = "state",
  className,
}: VoiceAuraProps) {
  const root = useRef<HTMLDivElement>(null)
  const effect = useRef<HTMLSpanElement>(null)
  const reactive = state === "listening" || state === "speaking"
  const observation = useRef<ReturnType<typeof observeAura>>(undefined)
  const initial = useRef(reactive && typeof level === "number" ? clamp(level) : 0)
  const resolvedRadius = effectRadius(radius)
  useEffectBounds(root, resolvedRadius)
  useEffect(() => {
    if (!effect.current) return
    const instance = observeAura(effect.current)
    observation.current = instance
    return () => {
      instance?.dispose()
      observation.current = undefined
    }
  }, [])
  useEffect(() => {
    observation.current?.update({ active, level, reactive })
  }, [active, level, reactive])

  return (
    <div
      ref={root}
      className={clsx("limo-voice-aura", className)}
      style={
        {
          "--limo-effect-radius": resolvedRadius,
          "--limo-aura-intensity": clamp(intensity),
        } as CSSProperties
      }
      data-active={active}
      data-state={state}
      data-placement={placement}
      data-palette={palette}
    >
      {children}
      <span
        ref={effect}
        className="limo-voice-aura-effect"
        aria-hidden="true"
        data-limo-effect=""
        data-suspended="true"
        style={{ "--limo-aura-level": initial.current } as CSSProperties}
      />
    </div>
  )
}
