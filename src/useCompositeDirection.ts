"use client"

import { useDirection } from "@base-ui/react/direction-provider"
import { useEffect, useRef, useState } from "react"

/** Base UI reads context for arrow keys, but flex layout follows the DOM. */
export function useCompositeDirection(dir?: string) {
  const ref = useRef<HTMLDivElement>(null)
  const inherited = useDirection()
  const explicit = dir === "ltr" || dir === "rtl" ? dir : undefined
  const [observed, setObserved] = useState<"ltr" | "rtl">()

  useEffect(() => {
    if (explicit) {
      setObserved(undefined)
      return
    }
    const group = ref.current
    const view = group?.ownerDocument.defaultView
    if (!group || !view) return

    const readDirection = () => {
      const actual = view.getComputedStyle(group).direction || group.closest("[dir]")?.getAttribute("dir")
      setObserved(actual === "ltr" || actual === "rtl" ? actual : undefined)
    }
    readDirection()
    if (!view.MutationObserver) return
    const observer = new view.MutationObserver(readDirection)
    for (let element: HTMLElement | null = group; element; element = element.parentElement) {
      observer.observe(element, { attributes: true, attributeFilter: ["dir", "class", "style"] })
    }
    return () => observer.disconnect()
  }, [explicit])

  return { ref, direction: explicit ?? observed ?? inherited }
}
