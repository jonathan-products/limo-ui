"use client"

import { clsx } from "clsx"
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export type LiquidGooeyMode = "morph" | "move"

export interface LiquidGooeyProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children?: ReactNode
  mode?: LiquidGooeyMode
  /** Merge strength from 0 to 1. Overrides `strength` when both are set. */
  intensity?: number
  /** Alias for `intensity`. */
  strength?: number
  paused?: boolean
  disabled?: boolean
  /** Decorative silhouette color. Defaults to the primary ink token. */
  fill?: string
}

export interface LiquidGooeyItemProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
  active?: boolean
  fill?: string
}

const DEFAULT_INTENSITY = 0.72

function clampIntensity(value: number | undefined, fallback: number) {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

function gooeyFilterId(reactId: string) {
  return "limo-gooey-" + reactId.replace(/[^a-zA-Z0-9_-]/g, "")
}

function isGooeyItem(node: ReactNode) {
  return (
    isValidElement(node) &&
    (node.type === LiquidGooeyItem ||
      (node.props as LiquidGooeyItemProps & { "data-limo-gooey-item"?: string })["data-limo-gooey-item"] !==
        undefined)
  )
}

function readReducedMotion(view: Window) {
  return Boolean(view.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
}

type BlobBox = {
  x: number
  y: number
  width: number
  height: number
  radius: string
  fill: string
}

function measureItem(root: HTMLElement, item: HTMLElement, view: Window): BlobBox {
  const host = root.getBoundingClientRect()
  const box = item.getBoundingClientRect()
  const scaleX = host.width && root.offsetWidth ? host.width / root.offsetWidth : 1
  const scaleY = host.height && root.offsetHeight ? host.height / root.offsetHeight : 1
  const style = view.getComputedStyle(item)
  const child = item.firstElementChild
  const nested = child instanceof HTMLElement ? view.getComputedStyle(child).borderRadius : ""
  const radius =
    style.borderRadius && style.borderRadius !== "0px"
      ? style.borderRadius
      : nested && nested !== "0px"
        ? nested
        : "9999px"
  return {
    x: (box.left - host.left) / scaleX,
    y: (box.top - host.top) / scaleY,
    width: box.width / scaleX,
    height: box.height / scaleY,
    radius,
    fill: item.style.getPropertyValue("--limo-gooey-item-fill") || "",
  }
}

function writeBlob(blob: HTMLElement, box: BlobBox) {
  const width = Math.max(0, box.width) + "px"
  const height = Math.max(0, box.height) + "px"
  const transform = "translate(" + box.x + "px, " + box.y + "px)"
  if (blob.style.width !== width) blob.style.width = width
  if (blob.style.height !== height) blob.style.height = height
  if (blob.style.transform !== transform) blob.style.transform = transform
  if (blob.style.borderRadius !== box.radius) blob.style.borderRadius = box.radius
  if (box.fill) {
    if (blob.style.background !== box.fill) blob.style.background = box.fill
  } else if (blob.style.background) blob.style.removeProperty("background")
  const hidden = box.width < 1 || box.height < 1
  if (blob.hidden !== hidden) blob.hidden = hidden
}

function collectItems(root: HTMLElement) {
  return [
    ...root.querySelectorAll<HTMLElement>(":scope > .limo-liquid-gooey-content > .limo-liquid-gooey-item"),
  ]
}

function activeItem(items: HTMLElement[]) {
  return (
    items.find((item) => item.dataset.active === "true") ??
    items.find((item) =>
      item.querySelector(
        '[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [data-checked], [data-active="true"]',
      ),
    ) ??
    items[0]
  )
}

function observeGooey(
  root: HTMLDivElement,
  backdrop: HTMLDivElement,
  read: () => { mode: LiquidGooeyMode; paused: boolean; disabled: boolean },
) {
  const ownerView = root.ownerDocument.defaultView
  if (!ownerView) return { sync() {}, dispose() {} }
  const view = ownerView

  let disposed = false
  let frame = 0
  let burst = 0
  let pointerActive = false
  let visible = typeof view.IntersectionObserver !== "function"
  const reduce = view.matchMedia?.("(prefers-reduced-motion: reduce)")

  function blobs() {
    return [...backdrop.querySelectorAll<HTMLElement>(".limo-liquid-gooey-blob")]
  }

  function present() {
    const state = read()
    return (
      !disposed &&
      !state.disabled &&
      !state.paused &&
      !root.ownerDocument.hidden &&
      visible &&
      root.isConnected
    )
  }

  function paint() {
    if (disposed) return
    const state = read()
    const reduced = readReducedMotion(view)
    const reducedFlag = String(reduced)
    if (root.dataset.reducedMotion !== reducedFlag) root.dataset.reducedMotion = reducedFlag
    if (state.disabled) return
    if (state.paused && backdrop.dataset.ready === "true") return
    const items = collectItems(root)
    const layers = blobs()
    if (state.mode === "move") {
      const current = activeItem(items)
      const box = current
        ? measureItem(root, current, view)
        : { x: 0, y: 0, width: 0, height: 0, radius: "9999px", fill: "" }
      if (layers[0]) writeBlob(layers[0], box)
      if (layers[1]) writeBlob(layers[1], box)
      return
    }
    items.forEach((item, index) => {
      const layer = layers[index]
      if (layer) writeBlob(layer, measureItem(root, item, view))
    })
  }

  function stop() {
    if (frame) view.cancelAnimationFrame(frame)
    frame = 0
  }

  function moving() {
    return (
      pointerActive ||
      burst > 0 ||
      (typeof root.getAnimations === "function" &&
        root.getAnimations({ subtree: true }).some((animation) => animation.playState === "running"))
    )
  }

  function tick() {
    frame = 0
    if (burst > 0) burst -= 1
    paint()
    if (!present() || readReducedMotion(view) || !moving()) return
    frame = view.requestAnimationFrame(tick)
  }

  function startTrack() {
    if (!frame && present() && !readReducedMotion(view)) frame = view.requestAnimationFrame(tick)
  }

  function sync() {
    if (disposed) return
    paint()
    const state = read()
    backdrop.dataset.ready = "true"
    if (!present() || readReducedMotion(view) || state.paused || state.disabled) {
      stop()
      return
    }
    burst = Math.max(burst, 20)
    startTrack()
  }

  const resize = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(sync) : undefined
  function watchItems() {
    resize?.disconnect()
    resize?.observe(root)
    for (const item of collectItems(root)) resize?.observe(item)
  }
  watchItems()
  const mutations = new view.MutationObserver((records) => {
    if (records.every((record) => backdrop.contains(record.target))) return
    watchItems()
    sync()
  })
  mutations.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [
      "aria-pressed",
      "aria-selected",
      "aria-checked",
      "data-checked",
      "data-active",
      "data-limo-gooey-item",
      "class",
      "hidden",
    ],
  })
  const intersection =
    typeof view.IntersectionObserver === "function"
      ? new view.IntersectionObserver(([entry]) => {
          if (!entry) return
          visible = entry.isIntersecting
          sync()
        })
      : undefined
  intersection?.observe(root)

  const onVisibility = () => sync()
  const onResize = () => sync()
  root.ownerDocument.addEventListener("visibilitychange", onVisibility)
  view.addEventListener("resize", onResize)
  const onPointerDown = () => {
    pointerActive = true
    sync()
  }
  const onPointerUp = () => {
    pointerActive = false
    sync()
  }
  const onMotion = () => sync()
  root.addEventListener("pointerdown", onPointerDown)
  view.addEventListener("pointerup", onPointerUp)
  view.addEventListener("pointercancel", onPointerUp)
  root.addEventListener("transitionrun", onMotion)
  root.addEventListener("transitionend", onMotion)
  root.addEventListener("animationstart", onMotion)
  root.addEventListener("animationend", onMotion)
  const modern = typeof reduce?.addEventListener === "function"
  if (modern) reduce?.addEventListener("change", sync)
  else reduce?.addListener?.(sync)

  paint()
  backdrop.dataset.ready = "false"
  view.requestAnimationFrame(() => {
    if (!disposed) {
      paint()
      backdrop.dataset.ready = "true"
      sync()
    }
  })

  return {
    sync,
    dispose() {
      disposed = true
      stop()
      resize?.disconnect()
      mutations.disconnect()
      intersection?.disconnect()
      root.ownerDocument.removeEventListener("visibilitychange", onVisibility)
      view.removeEventListener("resize", onResize)
      root.removeEventListener("pointerdown", onPointerDown)
      view.removeEventListener("pointerup", onPointerUp)
      view.removeEventListener("pointercancel", onPointerUp)
      root.removeEventListener("transitionrun", onMotion)
      root.removeEventListener("transitionend", onMotion)
      root.removeEventListener("animationstart", onMotion)
      root.removeEventListener("animationend", onMotion)
      if (modern) reduce?.removeEventListener("change", sync)
      else reduce?.removeListener?.(sync)
    },
  }
}

export function LiquidGooeyItem({
  children,
  className,
  active,
  fill,
  style,
  ...props
}: LiquidGooeyItemProps) {
  return (
    <div
      {...props}
      className={clsx("limo-liquid-gooey-item", className)}
      data-limo-gooey-item=""
      data-active={active ? "true" : undefined}
      style={fill ? ({ ...style, "--limo-gooey-item-fill": fill } as CSSProperties) : style}
    >
      {children}
    </div>
  )
}

LiquidGooeyItem.displayName = "LiquidGooeyItem"

export function LiquidGooey({
  children,
  mode = "morph",
  intensity,
  strength,
  paused = false,
  disabled = false,
  fill,
  className,
  style,
  ...props
}: LiquidGooeyProps) {
  const reactId = useId()
  const filterId = gooeyFilterId(reactId)
  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const observation = useRef<ReturnType<typeof observeGooey>>(undefined)
  const amount = clampIntensity(intensity ?? strength, DEFAULT_INTENSITY)
  const blur = 4 + amount * 12
  const contrast = 12 + amount * 10
  const bias = -(contrast * 0.42)
  const items = Children.toArray(children)
  const blobCount = disabled ? 0 : mode === "move" ? 2 : items.length
  const state = useRef({ mode, paused, disabled })
  state.current = { mode, paused, disabled }

  useIsoLayoutEffect(() => {
    if (!root.current || !backdrop.current) return
    const instance = observeGooey(root.current, backdrop.current, () => state.current)
    observation.current = instance
    return () => {
      instance.dispose()
      observation.current = undefined
    }
  }, [])

  useIsoLayoutEffect(() => {
    observation.current?.sync()
  }, [mode, paused, disabled, amount, items.length, blobCount])

  return (
    <div
      {...props}
      ref={root}
      className={clsx("limo-liquid-gooey", className)}
      data-mode={mode}
      data-paused={paused ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
      style={
        {
          ...style,
          "--limo-gooey-intensity": String(amount),
          ...(fill ? { "--limo-gooey-fill": fill } : null),
        } as CSSProperties
      }
    >
      <svg className="limo-liquid-gooey-defs" aria-hidden="true" focusable="false">
        <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${contrast} ${bias}`}
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      <div
        ref={backdrop}
        className="limo-liquid-gooey-backdrop"
        aria-hidden="true"
        hidden={disabled}
        data-limo-gooey-layer=""
        style={disabled ? undefined : { filter: `url(#${filterId})` }}
      >
        {Array.from({ length: blobCount }, (_, index) => (
          <span
            key={mode === "move" ? (index === 0 ? "lead" : "trail") : index}
            className="limo-liquid-gooey-blob"
            data-role={mode === "move" ? (index === 0 ? "lead" : "trail") : "item"}
          />
        ))}
      </div>
      <div className="limo-liquid-gooey-content">
        {items.map((child, index) =>
          isGooeyItem(child) ? (
            child
          ) : (
            <LiquidGooeyItem key={isValidElement(child) && child.key != null ? child.key : index}>
              {child}
            </LiquidGooeyItem>
          ),
        )}
      </div>
    </div>
  )
}
