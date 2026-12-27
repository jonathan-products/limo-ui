"use client"

import { useEffect, useLayoutEffect, useRef } from "react"

export type LimoMotionPreset = "step" | "filter" | "lift" | "reveal" | "confirm" | "invalid"
export interface LimoMotionOptions {
  preset: LimoMotionPreset
  /** Reverse logical travel. Ordered numeric steps infer this from the last key. */
  reverse?: boolean
  disabled?: boolean
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect
const running = new WeakMap<HTMLElement, Animation>()
const rest = { opacity: "1", transform: "none" }

function frames({ preset, reverse }: LimoMotionOptions, rtl: boolean): Keyframe[] {
  const distance = rtl !== !!reverse ? "calc(-1 * var(--limo-space-2))" : "var(--limo-space-2)"
  switch (preset) {
    case "step":
      return [{ opacity: "0.65", transform: "translateX(" + distance + ")" }, rest]
    case "reveal":
      // Retract a decorative cover. The live workspace never changes coordinates.
      return [
        { opacity: "0.42", transform: "scaleX(1)" },
        { opacity: "0", transform: "scaleX(0)" },
      ]
    case "lift":
      return [{ opacity: "0.7", transform: "translateY(var(--limo-space-2))" }, rest]
    case "filter":
      return [{ opacity: "0.65", transform: "none" }, rest]
    case "confirm":
      return [{ transform: "scale(0.82)" }, { transform: "scale(1.06)" }, rest]
    case "invalid":
      return [rest, { transform: "translateX(-3px)" }, { transform: "translateX(2px)" }, rest]
  }
}

function duration(style: CSSStyleDeclaration, fast: boolean) {
  const speed = Number(style.getPropertyValue("--limo-speed").trim() || 1)
  if (!(speed > 0)) return 0
  const token = style.getPropertyValue(fast ? "--limo-fast" : "--limo-duration").trim()
  if (/^[\d.]+m?s$/.test(token)) return parseFloat(token) * (token.endsWith("ms") ? 1 : 1000)
  if (token && typeof CSSNumericValue !== "undefined") {
    try {
      return CSSNumericValue.parse(token).to("ms").value
    } catch {
      // Older Typed OM implementations cannot convert every calc() expression.
    }
  }
  return (fast ? 130 : 220) * speed
}

/** Animate an otherwise stationary content layer. The caller owns the state and focus. */
export function animateLimo(element: HTMLElement, options: LimoMotionOptions): Animation | undefined {
  const previous = running.get(element)
  const view = element.ownerDocument.defaultView
  const media = view?.matchMedia?.("(prefers-reduced-motion: reduce)")
  if (!view || !element.animate || options.disabled || media?.matches) {
    previous?.cancel()
    return
  }
  const style = view.getComputedStyle(element)
  const path = frames(options, style.direction === "rtl")
  const interrupted = previous && previous.playState !== "finished" && previous.playState !== "idle"
  const keyframes = interrupted
    ? [{ opacity: style.opacity, transform: style.transform }, ...path.slice(1)]
    : path
  if (interrupted) previous.cancel()
  const time = duration(style, options.preset === "filter")
  if (!Number.isFinite(time) || time <= 0) return
  const easing = style.getPropertyValue("--limo-ease").trim() || "ease-out"
  let motion: Animation
  try {
    motion = element.animate(keyframes, { id: "limo-panel", duration: time, easing })
  } catch {
    // A host may provide a CSS easing list which is invalid for one WAAPI effect.
    return
  }
  running.set(element, motion)
  const cancel = () => motion.cancel()
  const release = () => {
    if (running.get(element) === motion) running.delete(element)
    media?.removeEventListener?.("change", cancel)
  }
  media?.addEventListener?.("change", cancel)
  motion.addEventListener("cancel", release, { once: true })
  motion.addEventListener("finish", release, { once: true })
  return motion
}

/** Play once per key change, preserving the mounted element and its local state. */
export function useLimoMotion<T extends HTMLElement>(
  key: string | number,
  { preset, reverse, disabled, selector }: LimoMotionOptions & { selector?: string },
) {
  const host = useRef<T>(null)
  const previous = useRef(key)
  const active = useRef<Animation | undefined>(undefined)

  useLayout(() => {
    const from = previous.current
    previous.current = key
    const target = selector ? host.current?.querySelector<HTMLElement>(selector) : host.current
    if (!target || disabled || (active.current?.effect as KeyframeEffect | undefined)?.target !== target) {
      active.current?.cancel()
      active.current = undefined
    }
    if (from === key || !target || disabled) return
    const backward = reverse ?? (typeof key === "number" && typeof from === "number" && key < from)
    active.current = animateLimo(target, { preset, reverse: backward })
  }, [key, preset, reverse, disabled, selector])

  useLayout(() => () => active.current?.cancel(), [])
  return host
}
