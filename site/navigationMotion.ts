import { useCallback, useEffect, useRef } from "react"
import { useLimoMotion, type LimoMotionPreset } from "@limo-ui/react"
import { componentIndex } from "./catalog"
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

const index = componentIndex.flatMap(({ entries }) => entries.map((item) => item.id))

export type PageMotion = "push" | "pop" | "next" | "previous" | "section" | "workspace"

export function pageMotion(current: string, destination: string): PageMotion | undefined {
  const [, route, id] = current.split("/")
  const [, next, target] = destination.split("/")
  if (next === "cases" && target) return "workspace"
  if (route === "cases" && id) return "pop"
  if (next === "components" && target) {
    if (route !== "components" || !id) return "push"
    if (id === target) return
    return index.indexOf(target) > index.indexOf(id) ? "next" : "previous"
  }
  if (route === "components" && id && next === "components") return "pop"
  if (!next) return "pop"
  if (!route) return "push"
  return "section"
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
    (intent: PageMotion | undefined, commit: (enter?: PageMotion) => void) => {
      interrupt()
      if (!intent || !motionEnabled()) return commit()
      if (intent !== "section" || !document.startViewTransition) return commit(intent)
      let transition: ViewTransition
      try {
        transition = document.startViewTransition(() => {
          // skipTransition still invokes the callback. Only the latest navigation may commit.
          if (pending.current !== transition) return
          // Exclude the destination from capture so it remains hit-testable during the fade.
          document.documentElement.setAttribute("data-live-page", "")
          flushSync(() => commit(intent))
        })
      } catch {
        // The host can refuse a snapshot. The CSS entrance still works on its own.
        return commit(intent)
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

// Site keyboard navigation is immediate. Package consumers decide their own input policy.
export function usePanelTransition<T extends HTMLElement>(
  view: string | number,
  preset: LimoMotionPreset = "step",
  selector?: string,
) {
  return useLimoMotion<T>(view, {
    preset,
    selector,
    disabled:
      typeof document !== "undefined" && document.documentElement.hasAttribute("data-site-keyboard"),
  })
}
