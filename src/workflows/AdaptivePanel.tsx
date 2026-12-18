"use client"

import { useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"

export function AdaptivePanel({ active, children }: { active: number; children: ReactNode }) {
  const [position, setPosition] = useState({ active, direction: "still" })
  if (position.active !== active) {
    setPosition({ active, direction: active > position.active ? "forward" : "back" })
  }
  return (
    <AdaptiveHeight direction={position.direction} contentClassName="limo-step-content">
      {children}
    </AdaptiveHeight>
  )
}
