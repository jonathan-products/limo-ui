"use client"

import { Dialog as Modal } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { useLayoutEffect, useRef, useState, type RefObject } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale } from "../locale.js"
import { rootProps } from "../overlays/shared.js"
import type { DialogProps } from "../overlays/surfaces.js"

interface TourProps extends DialogProps {
  target?: RefObject<HTMLElement | null>
}

const edge = 12
const gap = 16

/** Only highlight the visible intersection, including nested scrolling panes. */
function visibleRect(element: HTMLElement | null, width: number, height: number) {
  if (!element?.isConnected) return
  let { left, top, right, bottom } = element.getBoundingClientRect()
  const ownStyle = getComputedStyle(element)
  if (left >= right || top >= bottom || ownStyle.visibility !== "visible" || ownStyle.opacity === "0")
    return
  for (let p = element.parentElement; p && p !== document.body; p = p.parentElement) {
    const style = getComputedStyle(p)
    if (style.opacity === "0") return
    if (style.overflowX === "visible" && style.overflowY === "visible") continue
    const rect = p.getBoundingClientRect()
    if (style.overflowX !== "visible") {
      left = Math.max(left, rect.left)
      right = Math.min(right, rect.right)
    }
    if (style.overflowY !== "visible") {
      top = Math.max(top, rect.top)
      bottom = Math.min(bottom, rect.bottom)
    }
  }
  left = Math.max(0, left)
  top = Math.max(0, top)
  right = Math.min(width, right)
  bottom = Math.min(height, bottom)
  if (left < right && top < bottom) return { left, top, right, bottom }
}

function measure(panel: HTMLElement, target: HTMLElement | null) {
  const width = document.documentElement.clientWidth
  const height = window.innerHeight
  const box = visibleRect(target, width, height)
  const w = panel.offsetWidth
  const h = Math.min(panel.scrollHeight + 2, height - 2 * edge)
  return { width, height, box, w, h }
}

function position(panel: HTMLElement, ring: HTMLElement, geometry: ReturnType<typeof measure>) {
  const { width, height, box, w, h } = geometry
  let x = (width - w) / 2
  let y = (height - h) / 2
  let maxHeight = height - 2 * edge
  if (box) {
    const { left, top, right, bottom } = box
    const below = height - bottom - gap - edge
    const above = top - gap - edge
    if (Math.max(above, below) < h && (width - right - gap - edge >= w || left - edge - gap >= w)) {
      x = width - right - gap - edge >= w ? right + gap : left - gap - w
      y = (top + bottom - h) / 2
    } else {
      x = (left + right - w) / 2
      if (Math.max(above, below) >= 100) maxHeight = Math.max(above, below)
      y = below >= h || below >= above ? bottom + gap : top - gap - Math.min(h, maxHeight)
    }
    ring.style.left = left - 5 + "px"
    ring.style.top = top - 5 + "px"
    ring.style.width = right - left + 10 + "px"
    ring.style.height = bottom - top + 10 + "px"
  }
  ring.hidden = !box
  panel.style.maxHeight = maxHeight + "px"
  panel.style.left = Math.max(edge, Math.min(x, width - edge - w)) + "px"
  panel.style.top = Math.max(edge, Math.min(y, height - edge - Math.min(h, maxHeight))) + "px"
}

function TourPanel({ target, title, description, footer, children }: TourProps) {
  const { locale } = useLimoLocale()
  const [missing, setMissing] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const previousTarget = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const card = panel.current
    const highlight = ring.current
    if (!card || !highlight) return
    let frame: number
    let previous: string | undefined
    // Transforms do not fire resize or scroll. Read only the active anchor and the
    // tour while open, skipping all DOM writes when the measured bounds match.
    const track = () => {
      const element = target?.current ?? null
      const geometry = measure(card, element)
      const { width, height, box, w, h } = geometry
      const signature = [width, height, w, h, box?.left, box?.top, box?.right, box?.bottom].join("/")
      if (signature !== previous) {
        const move =
          previousTarget.current && previousTarget.current !== element && box && !highlight.hidden
        highlight.toggleAttribute("data-moving", Boolean(move))
        position(card, highlight, geometry)
        if (previous === undefined || Boolean(box) !== Boolean(previousTarget.current))
          setMissing(Boolean(target) && !box)
        previousTarget.current = box ? element : null
        previous = signature
      }
      frame = requestAnimationFrame(track)
    }
    track()
    return () => cancelAnimationFrame(frame)
  }, [target])
  return (
    <>
      <Modal.Backdrop className="limo-backdrop limo-tour-shade">
        <div aria-hidden ref={ring} className="limo-tour-ring" />
      </Modal.Backdrop>
      <Modal.Popup ref={panel} className="limo-overlay limo-tour-card">
        <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
          <div className="limo-surface-header">
            <div>
              <Modal.Title className="limo-overlay-title">{title}</Modal.Title>
              {description != null && (
                <Modal.Description className="limo-overlay-description">{description}</Modal.Description>
              )}
            </div>
            <Modal.Close aria-label={locale === "zh-CN" ? "关闭" : "Close"} className="limo-overlay-close">
              <X size={16} aria-hidden />
            </Modal.Close>
          </div>
          {missing && (
            <p className="limo-tour-missing" role="status">
              {locale === "zh-CN"
                ? "当前目标不可见。你可以继续或关闭引导。"
                : "This target is not visible. You can continue or close the tour."}
            </p>
          )}
          {children}
          {footer}
        </AdaptiveHeight>
      </Modal.Popup>
    </>
  )
}

export function TourSurface(props: TourProps) {
  return (
    <Modal.Root {...rootProps(props)} modal="trap-focus">
      {props.trigger && <Modal.Trigger render={props.trigger} />}
      <Modal.Portal>
        <TourPanel {...props} />
      </Modal.Portal>
    </Modal.Root>
  )
}
