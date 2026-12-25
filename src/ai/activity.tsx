"use client"

import type { ReactNode } from "react"
import { BorderBeam, type BorderBeamVariant } from "./BorderBeam.js"

export type ActivityMotion = false | "beam" | "pulse" | "pulse-inner" | "pulse-outside"

export function resolveActivityVariant(
  activity: ActivityMotion | undefined,
): BorderBeamVariant | undefined {
  if (!activity) return
  if (activity === "beam") return "rotate"
  if (activity === "pulse") return "pulse-inner"
  return activity
}

export function ActivityFrame({
  activity,
  active,
  children,
}: {
  activity?: ActivityMotion
  active: boolean
  children: ReactNode
}) {
  const variant = resolveActivityVariant(activity)
  if (!variant) return children
  return (
    <BorderBeam active={active} variant={variant} palette="accent">
      {children}
    </BorderBeam>
  )
}
