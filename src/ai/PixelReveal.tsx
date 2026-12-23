"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { imageSource } from "./artifact-image-source.js"
import type { GeneratedImageStatus } from "./artifacts-images.js"
import { usePixelMosaic, type PixelResolveStyle } from "./pixel-mosaic.js"

export interface PixelRevealProps {
  alt: string
  status: GeneratedImageStatus
  src?: string
  previousSrc?: string
  aspectRatio?: number
  pixelSize?: number
  resolve?: PixelResolveStyle
  labels?: { generating?: string; error?: string }
  retry?: ReactNode
  onLoad?: () => void
  onError?: () => void
  className?: string
}

const messages = {
  en: { generating: "Generating image", error: "Image unavailable" },
  "zh-CN": { generating: "正在生成图片", error: "图片不可用" },
} satisfies Record<LimoLocale, { generating: string; error: string }>

interface ImageResult {
  source?: string
  image?: HTMLImageElement
  previous?: HTMLImageElement
  failed?: boolean
}

function usePreviousImage(source: string | undefined) {
  const [image, setImage] = useState<HTMLImageElement>()
  useEffect(() => {
    if (!source) return
    const preview = new Image()
    preview.onload = () => setImage(preview)
    preview.src = source
    return () => {
      preview.onload = null
    }
  }, [source])
  return image?.getAttribute("src") === source ? image : undefined
}

export function PixelReveal({
  alt,
  status,
  src,
  previousSrc,
  aspectRatio = 4 / 3,
  pixelSize = 14,
  resolve = "dissolve",
  labels,
  retry,
  onLoad,
  onError,
  className,
}: PixelRevealProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const source = status === "ready" ? imageSource(src) : undefined
  const [result, setResult] = useState<ImageResult>({ source })
  if (result.source !== source) {
    setResult({ source, previous: result.image ?? result.previous })
  }

  const photoRef = useRef<HTMLImageElement>(null)
  const settled = useRef<HTMLImageElement>(null)
  const invalid = status === "ready" && !source
  const reportedInvalid = useRef<{ src?: string } | undefined>(undefined)
  const settle = useCallback(
    (image: HTMLImageElement, failed: boolean) => {
      if (photoRef.current !== image || settled.current === image) return
      settled.current = image
      setResult((current) => ({ ...current, image: failed ? undefined : image, failed }))
      if (failed) onError?.()
      else onLoad?.()
    },
    [onLoad, onError],
  )

  useEffect(() => {
    if (!invalid) {
      reportedInvalid.current = undefined
      return
    }
    if (reportedInvalid.current && reportedInvalid.current.src === src) return
    reportedInvalid.current = { src }
    onError?.()
  }, [invalid, src, onError])

  useEffect(() => {
    const image = photoRef.current
    if (image?.complete) settle(image, image.naturalWidth === 0)
  }, [settle, source])

  const current = result.source === source ? result.image : undefined
  const failed = status === "error" || invalid || (result.source === source && result.failed)
  const pending = !failed && !current
  const remembered = result.image !== current ? result.image : result.previous
  const requestedPrevious = imageSource(previousSrc)
  const previous = usePreviousImage(
    requestedPrevious !== remembered?.getAttribute("src") && requestedPrevious !== source
      ? requestedPrevious
      : undefined,
  )
  const [revealed, setRevealed] = useState<HTMLImageElement>()
  const canvasRef = usePixelMosaic({
    active: !failed,
    image: current,
    previous: previous ?? remembered,
    pixelSize: Number.isFinite(pixelSize) ? Math.min(80, Math.max(6, pixelSize)) : 14,
    resolve,
    onRevealed: setRevealed,
  })

  return (
    <div className={clsx("limo-pixel-reveal", className)}>
      <figure
        className="limo-pixel-reveal-frame"
        style={{ aspectRatio: Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 4 / 3 }}
        aria-busy={pending}
        data-error={failed || undefined}
      >
        {source && !failed && (
          <img
            key={source}
            ref={photoRef}
            src={source}
            alt={alt}
            hidden={!current}
            onLoad={(event) => settle(event.currentTarget, false)}
            onError={(event) => settle(event.currentTarget, true)}
          />
        )}
        {!failed && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-complete={current && revealed === current ? "" : undefined}
          />
        )}
      </figure>
      <div className="limo-pixel-reveal-feedback">
        <span role="status">
          {failed
            ? (labels?.error ?? copy.error)
            : pending
              ? (labels?.generating ?? copy.generating)
              : null}
        </span>
        {failed && retry && <div className="limo-pixel-reveal-retry">{retry}</div>}
      </div>
    </div>
  )
}
