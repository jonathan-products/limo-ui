"use client"

import { useEffect, useLayoutEffect, type RefObject } from "react"

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Move one decorative layer. Keep focus, hit testing and selected state on the real row. */
export function useRowSelection(
  list: RefObject<HTMLElement | null>,
  selector: string,
  selection: string | null | undefined,
  rows: readonly unknown[],
  fit: "row" | "item" = "row",
) {
  useLayout(() => {
    const root = list.current
    if (!root) return
    const row = root.querySelector<HTMLElement>(selector)
    if (!row || typeof ResizeObserver === "undefined") {
      root.removeAttribute("data-limo-row-selection")
      return
    }
    const place = (resize: boolean) => {
      const y = row.offsetTop + "px"
      const size = row.offsetHeight + "px"
      const style = root.style
      const x = fit === "item" ? row.offsetLeft + "px" : ""
      const width = fit === "item" ? row.offsetWidth + "px" : ""
      if (
        resize &&
        x === style.getPropertyValue("--limo-item-left") &&
        width === style.getPropertyValue("--limo-item-width") &&
        y === style.getPropertyValue("--limo-row-top") &&
        size === style.getPropertyValue("--limo-row-height")
      )
        return
      root.setAttribute("data-limo-row-selection", resize ? "resize" : "move")
      if (fit === "item") {
        style.setProperty("--limo-item-left", x)
        style.setProperty("--limo-item-width", width)
      }
      style.setProperty("--limo-row-top", y)
      style.setProperty("--limo-row-height", size)
    }
    place(false)
    const observer = new ResizeObserver(() => place(true))
    observer.observe(root)
    observer.observe(row)
    return () => observer.disconnect()
  }, [list, selector, selection, rows, fit])
}
