"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

/** Observe natural content, never the animated wrapper. Interruptible CSS handles reversals. */
export function AdaptivePanel({ active, children }: { active: number; children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number>()
  const [position, setPosition] = useState({ active, direction: "still" })
  if (position.active !== active) {
    setPosition({ active, direction: active > position.active ? "forward" : "back" })
  }
  useEffect(() => {
    const element = content.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setHeight(Math.ceil(entry.contentRect.height))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="limo-adaptive" data-direction={position.direction} style={{ height }}>
      <div ref={content} className="limo-step-content">
        {children}
      </div>
    </div>
  )
}
