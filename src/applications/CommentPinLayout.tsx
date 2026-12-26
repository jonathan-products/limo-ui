import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { CommentPinThread } from "./CommentPin.js"

interface Size {
  width: number
  height: number
}

interface Marker {
  threads: readonly CommentPinThread[]
  left: number
  top: number
  width: number
  above: boolean
  right: boolean
}

function marker(threads: readonly CommentPinThread[], frame: Size): Marker {
  const { x, y } = threads[0]
  const width = threads.length > 1 ? 78 : 44
  const anchorX = frame.width * x
  const anchorY = frame.height * y
  const right = anchorX + width > frame.width
  const above = anchorY >= 44
  const left = Math.max(0, Math.min(frame.width - width, anchorX - (right ? width : 0)))
  const top = Math.max(0, Math.min(frame.height - 44, anchorY - (above ? 44 : 0)))
  return { threads, left, top, width, right, above }
}

function touches(a: Marker, b: Marker) {
  return a.left < b.left + b.width + 6 && b.left < a.left + a.width + 6 && Math.abs(a.top - b.top) < 50
}

// Growing a cluster can bring another target into its bounds. Recheck until all hit areas are disjoint.
function groupPins(threads: readonly CommentPinThread[], frame: Size) {
  if (!threads.length) return []
  if (!frame.width || !frame.height) return [marker(threads, frame)]
  return threads.reduce<Marker[]>((markers, thread) => {
    let next = marker([thread], frame)
    let remaining = markers
    while (remaining.some((other) => touches(next, other))) {
      const matching = remaining.filter((other) => touches(next, other))
      remaining = remaining.filter((other) => !touches(next, other))
      next = marker([...matching.flatMap((other) => other.threads), ...next.threads], frame)
    }
    return [...remaining, next]
  }, [])
}

export function validPins(threads: readonly CommentPinThread[]) {
  const ordered = new Map<string, CommentPinThread>()
  for (const thread of threads) {
    const { id, x, y } = thread
    if (!id || ordered.has(id) || ![x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) continue
    ordered.set(id, thread)
  }
  return Array.from(ordered.values())
}

export const usePinLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

export function useMarkers(threads: readonly CommentPinThread[]) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  usePinLayout(() => {
    const element = frame.current!
    const view = element.ownerDocument.defaultView!
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    }
    measure()
    const observer = view.ResizeObserver && new view.ResizeObserver(measure)
    observer?.observe(element)
    view.addEventListener("resize", measure)
    element.addEventListener("load", measure, true)
    return () => {
      observer?.disconnect()
      view.removeEventListener("resize", measure)
      element.removeEventListener("load", measure, true)
    }
  }, [])
  return { frame, markers: groupPins(threads, size) }
}
