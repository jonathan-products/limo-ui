"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { clsx } from "clsx"

export type AdaptiveHeightProps = {
  children: ReactNode
  className?: string
  contentClassName?: string
  direction?: string
}

// Coalesce synchronous reflows. Writing during observation can cause a resize loop in nested panels.
function observeHeight(inner: HTMLElement, shell: HTMLElement) {
  let frame: number | undefined
  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return
    const { height, width } = entry.contentRect
    if (frame !== undefined) cancelAnimationFrame(frame)
    // Contain new lines on the very first paint, before transitionrun can take over.
    const growing = height > Number.parseFloat(shell.style.height)
    shell.toggleAttribute("data-limo-growing", growing)
    frame = requestAnimationFrame(() => {
      // A hidden panel has no layout. Let it reopen at its natural height.
      shell.style.height = width === 0 && height === 0 ? "" : Math.ceil(height) + "px"
      frame = growing ? requestAnimationFrame(() => shell.removeAttribute("data-limo-growing")) : undefined
    })
  })
  observer.observe(inner)
  return () => {
    if (frame !== undefined) cancelAnimationFrame(frame)
    shell.removeAttribute("data-limo-growing")
    observer.disconnect()
  }
}

// An ancestor can follow a nested transition directly, without easing each frame again.
function followNestedHeight(shell: HTMLElement) {
  const pending = new Map<Element, number>()
  const mark = (event: TransitionEvent) => {
    const target = event.target
    if (!(target instanceof HTMLElement) || target.closest(".limo-adaptive") !== shell) return
    if (event.propertyName !== "height" && event.propertyName !== "block-size") return
    if (event.pseudoElement && event.pseudoElement !== "::details-content") return
    const frame = pending.get(target)
    if (frame !== undefined) cancelAnimationFrame(frame)
    pending.delete(target)
    if (event.type === "transitionrun") {
      target.setAttribute("data-limo-resizing", "")
      return
    }
    // Keep ancestors at auto through the final ResizeObserver delivery, including reversals.
    const release = () => {
      target.removeAttribute("data-limo-resizing")
      pending.delete(target)
    }
    pending.set(
      target,
      requestAnimationFrame(() => {
        pending.set(target, requestAnimationFrame(release))
      }),
    )
  }
  shell.addEventListener("transitionrun", mark)
  shell.addEventListener("transitionend", mark)
  shell.addEventListener("transitioncancel", mark)
  return () => {
    pending.forEach((frame) => cancelAnimationFrame(frame))
    shell.removeEventListener("transitionrun", mark)
    shell.removeEventListener("transitionend", mark)
    shell.removeEventListener("transitioncancel", mark)
  }
}

/** Observe the natural inner box. Only its parent changes size, never the measured content. */
export function AdaptiveHeight({ children, className, contentClassName, direction }: AdaptiveHeightProps) {
  const content = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const inner = content.current
    const shell = inner?.parentElement
    if (!shell || !inner || typeof ResizeObserver === "undefined") return
    const stopObserving = observeHeight(inner, shell)
    const stopFollowing = followNestedHeight(shell)
    return () => {
      stopObserving()
      stopFollowing()
    }
  }, [])
  return (
    <div className={clsx("limo-adaptive", className)} data-direction={direction}>
      <div ref={content} className={clsx("limo-natural", contentClassName)}>
        {children}
      </div>
    </div>
  )
}
