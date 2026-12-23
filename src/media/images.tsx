"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { useEffect, useRef, useState, type ReactElement, type RefObject } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { EmptyState } from "../foundations/content.js"
import { Dialog } from "../overlays/surfaces.js"

const en = {
  "No images": "No images",
  carousel: "carousel",
  "Previous image": "Previous image",
  "Next image": "Next image",
  " images": " images",
  "Image unavailable": "Image unavailable",
  Zoom: "Zoom",
  "Horizontal position": "Horizontal position",
  "Vertical position": "Vertical position",
  "Apply crop": "Apply crop",
}
const copy = {
  en,
  "zh-CN": {
    "No images": "暂无图片",
    carousel: "轮播图",
    "Previous image": "上一张图片",
    "Next image": "下一张图片",
    " images": " 图片",
    "Image unavailable": "图片不可用",
    Zoom: "缩放",
    "Horizontal position": "水平位置",
    "Vertical position": "垂直位置",
    "Apply crop": "应用裁剪",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface GalleryImage {
  id: string
  src: string
  alt: string
}
export interface CarouselProps {
  label: string
  images: readonly GalleryImage[]
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
}
function imageIndex(index: number, count: number) {
  return Number.isFinite(index) ? Math.min(Math.max(0, count - 1), Math.max(0, Math.trunc(index))) : 0
}
// Keep the opaque base and the incoming image in the same paint order on reversal.
function CarouselPhoto({ image }: { image: GalleryImage }) {
  const [loaded, setLoaded] = useState([image.src])
  const base = useRef<HTMLImageElement>(null)
  const target = loaded.indexOf(image.src)
  const layers = target < 0 ? [...loaded, image.src] : loaded
  const visibleThrough = target < 0 ? loaded.length - 1 : target

  useEffect(() => {
    if (target < 0 || loaded.length === 1) return
    const frame = base.current?.parentElement
    const fades = frame?.getAnimations?.({ subtree: true }) ?? []
    // Cancellation includes rapid changes of direction and switching to reduced motion.
    let current = true
    void Promise.allSettled(fades.map((fade) => fade.finished)).then(() => {
      if (current) setLoaded([image.src])
    })
    return () => {
      current = false
    }
  }, [image.src, loaded, target])

  return (
    <>
      {layers.map((src, index) => {
        const active = src === image.src
        const pending = active && target < 0
        return (
          <img
            key={src}
            ref={index === 0 ? base : undefined}
            src={src}
            alt={active ? image.alt : ""}
            aria-hidden={!active || undefined}
            draggable={false}
            className={index === 0 ? undefined : "limo-carousel-overlay"}
            data-visible={index <= visibleThrough || undefined}
            onLoad={pending ? () => setLoaded(layers) : undefined}
            onError={pending ? () => setLoaded([src]) : undefined}
          />
        )
      })}
    </>
  )
}

function CarouselContent({
  label,
  images,
  index,
  defaultIndex = 0,
  onIndexChange,
  focusRef,
}: CarouselProps & { focusRef?: RefObject<HTMLElement | null> }) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [local, setLocal] = useState(defaultIndex)
  const touch = useRef<number | null>(null)
  const current = imageIndex(index ?? local, images.length)
  const image = images[current]
  function change(next: number) {
    const safe = imageIndex(next, images.length)
    if (safe === current) return
    if (index === undefined) setLocal(safe)
    onIndexChange?.(safe)
  }
  if (!image) return <EmptyState title={m["No images"]} />
  return (
    <section
      ref={focusRef}
      tabIndex={focusRef ? -1 : undefined}
      aria-label={label}
      aria-roledescription={m.carousel}
      className="limo-carousel"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
        event.preventDefault()
        const direction = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1
        change(current + (event.key === "ArrowRight" ? direction : -direction))
      }}
    >
      <figure
        onTouchStart={(event) => {
          touch.current = event.touches.length === 1 ? event.touches[0].clientX : null
        }}
        onTouchCancel={() => {
          touch.current = null
        }}
        onTouchEnd={(event) => {
          const delta =
            touch.current === null ? 0 : (event.changedTouches[0]?.clientX ?? touch.current) - touch.current
          touch.current = null
          const direction = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1
          if (Math.abs(delta) > 35) change(current + (delta < 0 ? direction : -direction))
        }}
      >
        <CarouselPhoto image={image} />
      </figure>
      <div className="limo-media-actions">
        <Button
          variant="secondary"
          size="sm"
          aria-disabled={current === 0 || undefined}
          onClick={() => change(current - 1)}
        >
          {m["Previous image"]}
        </Button>
        <span aria-live="polite">
          {current + 1} / {images.length}
        </span>
        <Button
          variant="secondary"
          size="sm"
          aria-disabled={current + 1 >= images.length || undefined}
          onClick={() => change(current + 1)}
        >
          {m["Next image"]}
        </Button>
      </div>
    </section>
  )
}

export function Carousel(props: CarouselProps) {
  return <CarouselContent {...props} />
}

export interface ImageLightboxProps extends Omit<CarouselProps, "label"> {
  title: string
  trigger: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
}
export function ImageLightbox({ title, trigger, open, onOpenChange, ...props }: ImageLightboxProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const focus = useRef<HTMLElement>(null)
  return (
    <Dialog
      title={title}
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      initialFocus={focus}
      className="limo-lightbox"
    >
      <CarouselContent label={title + m[" images"]} {...props} focusRef={focus} />
    </Dialog>
  )
}

export interface ImageGalleryPickerProps {
  label: string
  images: readonly GalleryImage[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  maxSelected?: number
  onValueChange?: (ids: string[]) => void
}
export function ImageGalleryPicker({
  label,
  images,
  value,
  defaultValue = [],
  maxSelected,
  onValueChange,
}: ImageGalleryPickerProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [local, setLocal] = useState(defaultValue)
  const ids = new Set(images.map(({ id }) => id))
  const selected = [...new Set(value ?? local)].filter((id) => ids.has(id))
  const cap =
    maxSelected != null && Number.isFinite(maxSelected) ? Math.max(0, Math.trunc(maxSelected)) : Infinity
  function toggle(id: string) {
    const existing = selected.includes(id)
    if (!existing && selected.length >= cap) return
    const next = existing ? selected.filter((value) => value !== id) : [...selected, id]
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  const gallery = (
    <div className="limo-gallery-picker" role="group" aria-label={label}>
      {images.map(({ id, alt, src }) => (
        <button
          type="button"
          key={id}
          aria-label={alt}
          aria-pressed={selected.includes(id)}
          disabled={!selected.includes(id) && selected.length >= cap}
          onClick={() => toggle(id)}
        >
          <img src={src} alt="" loading="lazy" />
          <span>{alt}</span>
        </button>
      ))}
      {images.length === 0 && <EmptyState title={m["No images"]} />}
    </div>
  )
  return <AdaptiveHeight>{gallery}</AdaptiveHeight>
}

export interface ImageCrop {
  x: number
  y: number
  width: number
  height: number
}
export interface ImageCropperProps {
  src: string
  alt: string
  aspect?: number
  onCrop: (crop: ImageCrop) => void
}
function rangeValue(
  key: string,
  value: number,
  label: string,
  min: number,
  max: number,
  step: number,
  onChange: (value: number) => void,
) {
  return (
    <label key={key}>
      {label}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </label>
  )
}
function LoadedCropper({ src, alt, aspect = 1, onCrop }: ImageCropperProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>()
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [horizontal, setHorizontal] = useState(50)
  const [vertical, setVertical] = useState(50)
  const ratio = Number.isFinite(aspect) && aspect >= 0.125 && aspect <= 8 ? aspect : 1
  const sourceWidth = dimensions?.width ?? 1
  const sourceHeight = dimensions?.height ?? 1
  const width = Math.max(1, Math.round(Math.min(sourceWidth, sourceHeight * ratio) / zoom))
  const height = Math.max(1, Math.round(Math.min(sourceHeight, sourceWidth / ratio) / zoom))
  const x = Math.round(((sourceWidth - width) * horizontal) / 100)
  const y = Math.round(((sourceHeight - height) * vertical) / 100)
  return (
    <div className="limo-cropper">
      <div className="limo-cropper-frame" style={{ aspectRatio: ratio }}>
        <img
          src={src}
          alt={alt}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget
            setError(!naturalWidth || !naturalHeight)
            if (naturalWidth && naturalHeight) setDimensions({ width: naturalWidth, height: naturalHeight })
          }}
          onError={() => {
            setError(true)
            setDimensions(undefined)
          }}
          style={
            dimensions
              ? {
                  width: (sourceWidth / width) * 100 + "%",
                  insetInlineStart: (-x / width) * 100 + "%",
                  top: (-y / height) * 100 + "%",
                }
              : undefined
          }
        />
      </div>
      {error && <p role="alert">{m["Image unavailable"]}</p>}
      <div className="limo-media-controls">
        {rangeValue("zoom", zoom, m.Zoom, 1, 4, 0.05, setZoom)}
        {rangeValue("horizontal", horizontal, m["Horizontal position"], 0, 100, 1, setHorizontal)}
        {rangeValue("vertical", vertical, m["Vertical position"], 0, 100, 1, setVertical)}
      </div>
      <Button size="sm" disabled={!dimensions} onClick={() => onCrop({ x, y, width, height })}>
        {m["Apply crop"]}
      </Button>
    </div>
  )
}
export function ImageCropper(props: ImageCropperProps) {
  return (
    <AdaptiveHeight>
      <LoadedCropper key={props.src} {...props} />
    </AdaptiveHeight>
  )
}
