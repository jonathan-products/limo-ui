import { useCallback, useEffect, useLayoutEffect, useRef } from "react"
import { flushSync } from "react-dom"

const reduced = "(prefers-reduced-motion: reduce)"

function motionEnabled() {
  const root = document.documentElement
  return (
    !root.hasAttribute("data-site-keyboard") &&
    !window.matchMedia(reduced).matches &&
    getComputedStyle(root).getPropertyValue("--limo-speed").trim() !== "0"
  )
}

// Only the browser retains the outgoing pixels. React owns one live destination.
export function usePageTransition() {
  const pending = useRef<ViewTransition | null>(null)
  const interrupt = useCallback(() => {
    pending.current?.skipTransition()
    pending.current = null
    document.documentElement.removeAttribute("data-live-page")
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const keyboard = () => root.toggleAttribute("data-site-keyboard", true)
    const pointer = () => root.removeAttribute("data-site-keyboard")
    window.addEventListener("keydown", keyboard, true)
    window.addEventListener("pointerdown", pointer, true)
    return () => {
      window.removeEventListener("keydown", keyboard, true)
      window.removeEventListener("pointerdown", pointer, true)
      pointer()
      interrupt()
    }
  }, [interrupt])

  return useCallback(
    (local: boolean, commit: (enter: boolean) => void) => {
      interrupt()
      if (local || !motionEnabled()) return commit(false)
      if (!document.startViewTransition) return commit(true)
      let transition: ViewTransition
      try {
        transition = document.startViewTransition(() => {
          // skipTransition still invokes the callback. Only the latest navigation may commit.
          if (pending.current !== transition) return
          // Exclude the destination from capture so it remains hit-testable during the fade.
          document.documentElement.setAttribute("data-live-page", "")
          flushSync(() => commit(true))
        })
      } catch {
        // The host can refuse a snapshot. The CSS entrance still works on its own.
        return commit(true)
      }
      pending.current = transition
      const release = () => {
        if (pending.current !== transition) return
        pending.current = null
        document.documentElement.removeAttribute("data-live-page")
      }
      void transition.finished.then(release, release)
    },
    [interrupt],
  )
}

// A numeric index describes ordered tabs. Other panels replace a collection in place.
function arrival(from: string | number, view: string | number, direction: string) {
  if (typeof view !== "number" || typeof from !== "number") return "translateY(var(--limo-space-1))"
  const forward = direction === "rtl" ? view < from : view > from
  return forward ? "translateX(var(--limo-space-2))" : "translateX(calc(-1 * var(--limo-space-2)))"
}

// Keep the panel mounted and reuse its visible frame on interruption. Only a
// different view starts travel, never a draft, locale change or manual resize.
export function usePanelTransition<T extends HTMLElement>(view: string | number, selector?: string) {
  const host = useRef<T>(null)
  const previous = useRef(view)
  const running = useRef<Animation | null>(null)

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = view
    if (from === view) return
    const target = selector ? host.current?.querySelector<HTMLElement>(selector) : host.current
    const prior = running.current
    if (!target?.animate || !motionEnabled()) return prior?.cancel()
    const style = getComputedStyle(target)
    const interrupted =
      prior &&
      prior.playState !== "finished" &&
      prior.playState !== "idle" &&
      (prior.effect as KeyframeEffect).target === target
    const start = interrupted
      ? { opacity: style.opacity, transform: style.transform }
      : { opacity: "0.45", transform: arrival(from, view, style.direction) }
    prior?.cancel()
    const duration = Number.parseFloat(style.animationDuration) * 1000
    if (!Number.isFinite(duration) || duration <= 0) return
    running.current = target.animate([start, { opacity: "1", transform: "none" }], {
      id: "limo-panel",
      duration,
      easing: style.animationTimingFunction,
    })
  }, [view, selector])

  useEffect(() => {
    const preference = window.matchMedia(reduced)
    const stop = () => running.current?.cancel()
    preference.addEventListener("change", stop)
    return () => {
      preference.removeEventListener("change", stop)
      stop()
    }
  }, [])
  return host
}
