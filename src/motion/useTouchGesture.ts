"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react"

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface TouchGesture {
  /** Decide whether this single touch is eligible. Leave native controls alone. */
  start: (event: TouchEvent) => boolean
  /** Deltas in CSS pixels. Return false to leave scrolling to the browser. */
  move: (x: number, y: number, active: boolean) => boolean
  /** Called once per accepted drag with true on cancellation. */
  end: (cancelled: boolean) => void
}

function listen(surface: HTMLElement, latest: RefObject<TouchGesture>) {
  let origin: { id: number; x: number; y: number } | undefined
  let active = false

  function finish(cancelled: boolean) {
    const claimed = active
    origin = undefined
    active = false
    if (claimed) latest.current.end(cancelled)
  }
  const cancel = () => finish(true)
  function start(event: TouchEvent) {
    cancel()
    if (event.touches.length !== 1 || !latest.current.start(event)) return
    const point = event.touches[0]
    origin = { id: point.identifier, x: point.clientX, y: point.clientY }
  }
  function move(event: TouchEvent) {
    if (!origin) return
    // A nested gesture may already own this contact. A native scroll can also
    // take over before the first cancellable move reaches us.
    if (event.defaultPrevented || !event.cancelable || event.touches.length !== 1) return cancel()
    const point = event.touches[0]
    if (point.identifier !== origin.id) return cancel()
    const x = point.clientX - origin.x
    const y = point.clientY - origin.y
    if (!active && Math.max(Math.abs(x), Math.abs(y)) < 8) return
    if (!latest.current.move(x, y, active)) return cancel()
    active = true
    event.preventDefault()
  }
  function release(event: TouchEvent) {
    const last = event.changedTouches[0]
    finish(event.touches.length !== 0 || (last != null && last.identifier !== origin?.id))
  }
  surface.addEventListener("touchstart", start, { passive: true })
  surface.addEventListener("touchmove", move, { passive: false })
  surface.addEventListener("touchend", release)
  surface.addEventListener("touchcancel", cancel)
  return {
    surface,
    cancel,
    detach() {
      surface.removeEventListener("touchstart", start)
      surface.removeEventListener("touchmove", move)
      surface.removeEventListener("touchend", release)
      surface.removeEventListener("touchcancel", cancel)
      cancel()
    },
  }
}

/** Claim a single-finger drag after 8px. Return a stable handler for Escape or host cancellation. */
export function useTouchGesture(ref: RefObject<HTMLElement | null>, gesture: TouchGesture) {
  const latest = useRef(gesture)
  const binding = useRef<ReturnType<typeof listen> | null>(null)
  useLayout(() => {
    const surface = ref.current
    if (binding.current?.surface !== surface) {
      binding.current?.detach()
      binding.current = surface ? listen(surface, latest) : null
    }
    latest.current = gesture
  })
  useLayout(
    () => () => {
      binding.current?.detach()
      binding.current = null
    },
    [],
  )
  return useCallback(() => binding.current?.cancel(), [])
}
