"use client"

import { clsx } from "clsx"
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { effectRadius, useEffectBounds } from "../effects/radius.js"

export type BorderBeamVariant = "rotate" | "line" | "pulse" | "pulse-inner" | "pulse-outside"

export interface BorderBeamProps {
  children: ReactNode
  active?: boolean
  variant?: BorderBeamVariant
  radius?: string | number
  /** Duration of a movement cycle in milliseconds. */
  duration?: number
  intensity?: number
  palette?: "accent" | "spectrum" | "neutral"
  className?: string
  onFadeOutEnd?: () => void
}

export function BorderBeam({
  children,
  active = true,
  variant = "rotate",
  radius,
  duration = 3200,
  intensity = 0.85,
  palette = "spectrum",
  className,
  onFadeOutEnd,
}: BorderBeamProps) {
  const root = useRef<HTMLDivElement>(null)
  const effect = useRef<HTMLSpanElement>(null)
  const callback = useRef(onFadeOutEnd)
  const wasActive = useRef(active)
  const resolvedRadius = effectRadius(radius)
  useEffectBounds(root, resolvedRadius)

  useEffect(() => {
    callback.current = onFadeOutEnd
  }, [onFadeOutEnd])

  useEffect(() => {
    const faded = wasActive.current && !active
    wasActive.current = active
    const element = effect.current
    if (!faded || !element) return

    // Flush the style so a real opacity transition is discoverable, including on reversal.
    const style = element.ownerDocument.defaultView?.getComputedStyle(element)
    void style?.opacity
    const fade = element
      .getAnimations?.()
      .find((animation) => "transitionProperty" in animation && animation.transitionProperty === "opacity")
    if (!fade) {
      callback.current?.()
      return
    }

    let current = true
    const settle = () => {
      if (current && element.isConnected && root.current?.dataset.active === "false") {
        callback.current?.()
      }
    }
    void fade.finished.then(settle, () => {
      // Switching to reduced motion can finish the fade by removing the transition.
      if (style?.opacity === "0") settle()
    })
    return () => {
      current = false
    }
  }, [active])

  return (
    <div
      ref={root}
      className={clsx("limo-border-beam", className)}
      style={
        {
          "--limo-effect-radius": resolvedRadius,
          "--limo-beam-cycle": Math.max(1, Number.isFinite(duration) ? duration : 3200) + "ms",
          "--limo-beam-intensity": Number.isFinite(intensity) ? Math.min(1, Math.max(0, intensity)) : 0.85,
        } as CSSProperties
      }
      data-active={active}
      data-variant={variant}
      data-palette={palette}
    >
      {children}
      <span ref={effect} className="limo-border-beam-effect" data-limo-effect="" aria-hidden="true" />
    </div>
  )
}
