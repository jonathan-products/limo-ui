"use client"

import { useState } from "react"

/** Keep keyboard and assistive activation immediate, including through a portal. */
export function usePopupMotion(onOpenChange?: (open: boolean) => void) {
  const [instant, setInstant] = useState(false)
  function change(open: boolean, { event }: { event: Event }) {
    const virtualClick = event.type === "click" && "detail" in event && event.detail === 0
    setInstant(event.type.startsWith("key") || virtualClick)
    onOpenChange?.(open)
  }
  return { change, instant: instant ? "" : undefined }
}
