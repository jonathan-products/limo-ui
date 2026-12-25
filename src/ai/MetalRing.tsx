"use client"

import { clsx } from "clsx"
import { useRef, type CSSProperties, type ReactNode } from "react"
import { effectRadius, useEffectBounds } from "../effects/radius.js"

export type MetalRingFinish = "silver" | "gold" | "chromatic"
export type MetalRingShape = "pill" | "circle" | "rounded"

export interface MetalRingProps {
  children: ReactNode
  /** Metallic finish. `palette` is accepted as an alias. */
  finish?: MetalRingFinish
  palette?: MetalRingFinish
  shape?: MetalRingShape
  /** Ring opacity from 0 to 1. `intensity` is accepted as an alias. */
  strength?: number
  intensity?: number
  /** Motion multiplier. `0` freezes the sheen on a still metallic ring. Values above `3` clamp to `3`. */
  speed?: number
  active?: boolean
  paused?: boolean
  glow?: boolean
  radius?: string | number
  className?: string
}

const finishes = new Set<MetalRingFinish>(["silver", "gold", "chromatic"])
const shapes = new Set<MetalRingShape>(["pill", "circle", "rounded"])

function clamp(value: number, fallback: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : fallback
}

function resolveFinish(finish: MetalRingFinish | undefined, palette: MetalRingFinish | undefined) {
  if (finish && finishes.has(finish)) return finish
  if (palette && finishes.has(palette)) return palette
  return "silver"
}

function resolveShape(shape: MetalRingShape | undefined) {
  return shape && shapes.has(shape) ? shape : "rounded"
}

function shapeRadius(shape: MetalRingShape, radius: string | undefined) {
  if (radius) return radius
  if (shape === "pill") return "var(--limo-radius-full)"
  if (shape === "circle") return "50%"
  return undefined
}

export function MetalRing({
  children,
  finish,
  palette,
  shape,
  strength,
  intensity,
  speed = 1,
  active = true,
  paused = false,
  glow = true,
  radius,
  className,
}: MetalRingProps) {
  const root = useRef<HTMLDivElement>(null)
  const resolvedFinish = resolveFinish(finish, palette)
  const resolvedShape = resolveShape(shape)
  const resolvedStrength = clamp(strength ?? intensity ?? 0.92, 0.92, 1)
  const resolvedSpeed = clamp(speed, 1, 3)
  const resolvedRadius = shapeRadius(resolvedShape, effectRadius(radius))
  const still = paused || resolvedSpeed === 0
  useEffectBounds(root, resolvedRadius)

  return (
    <div
      ref={root}
      className={clsx("limo-metal-ring", className)}
      style={
        {
          "--limo-effect-radius": resolvedRadius,
          "--limo-metal-strength": resolvedStrength,
          "--limo-metal-cycle": (resolvedSpeed === 0 ? 3200 : 3200 / resolvedSpeed) + "ms",
        } as CSSProperties
      }
      data-active={active}
      data-paused={still}
      data-finish={resolvedFinish}
      data-shape={resolvedShape}
      data-glow={glow}
    >
      {children}
      <span className="limo-metal-ring-glow" data-limo-effect="" aria-hidden="true" />
      <span className="limo-metal-ring-effect" data-limo-effect="" aria-hidden="true" />
    </div>
  )
}
