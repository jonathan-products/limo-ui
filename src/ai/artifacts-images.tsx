"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { Image as ImageIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Skeleton } from "../controls/status.js"

function imageSource(src: string | undefined) {
  if (!src?.trim()) return undefined
  try {
    const protocol = new URL(src, "https://limo.invalid").protocol
    return protocol === "https:" || protocol === "http:" || protocol === "blob:" ? src : undefined
  } catch {
    return undefined
  }
}

export type GeneratedImageStatus = "generating" | "ready" | "error"

export interface GeneratedImageRevealProps {
  alt: string
  src?: string
  status: GeneratedImageStatus
  aspectRatio?: number
  loadingLabel?: string
  errorLabel?: string
  onLoad?: () => void
  onError?: () => void
  className?: string
}

export function GeneratedImageReveal({
  alt,
  src,
  status,
  aspectRatio = 4 / 3,
  loadingLabel = "Generating image",
  errorLabel = "Image unavailable",
  onLoad,
  onError,
  className,
}: GeneratedImageRevealProps) {
  const source = status === "ready" ? imageSource(src) : undefined
  const [result, setResult] = useState<{ source?: string; state?: "loaded" | "error" }>({ source })
  if (result.source !== source) setResult({ source })
  const finished = source && source === result.source ? result.state : undefined
  const failed = status === "error" || (status === "ready" && !source) || finished === "error"
  const pending = !failed && finished !== "loaded"
  return (
    <figure
      className={clsx("limo-generated-reveal", className)}
      style={{ aspectRatio: Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 4 / 3 }}
      aria-busy={pending}
      data-loaded={finished === "loaded" ? "" : undefined}
    >
      {pending && <Skeleton className="limo-reveal-placeholder" />}
      {!failed && source && (
        <img
          key={source}
          src={source}
          alt={alt}
          onLoad={() => {
            setResult({ source, state: "loaded" })
            onLoad?.()
          }}
          onError={() => {
            setResult({ source, state: "error" })
            onError?.()
          }}
        />
      )}
      {(pending || failed) && (
        <div className="limo-reveal-status" role="status">
          <ImageIcon size={19} aria-hidden="true" /> {failed ? errorLabel : loadingLabel}
        </div>
      )}
    </figure>
  )
}

export interface GeneratedImageItem {
  id: string
  title: string
  alt: string
  src: string
  thumbnail?: string
}

export interface GeneratedImageGalleryProps {
  label: string
  images: readonly GeneratedImageItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  emptyMessage?: ReactNode
  className?: string
}

export function GeneratedImageGallery({
  label,
  images,
  value,
  defaultValue,
  onValueChange,
  emptyMessage = "No images yet.",
  className,
}: GeneratedImageGalleryProps) {
  const [local, setLocal] = useState(defaultValue)
  const shown = images.find((image) => image.id === (value ?? local)) ?? images[0]
  const gallery = (
    <section className={clsx("limo-generated-gallery", className)} aria-label={label}>
      {shown ? (
        <>
          <GeneratedImageReveal status="ready" alt={shown.alt} src={shown.src} />
          <div className="limo-generated-options" role="group" aria-label="Image options">
            {images.map((image) => {
              const preview = imageSource(image.thumbnail ?? image.src)
              return (
                <button
                  type="button"
                  key={image.id}
                  aria-pressed={image.id === shown.id}
                  onClick={() => {
                    if (image.id === shown.id) return
                    if (value === undefined) setLocal(image.id)
                    onValueChange?.(image.id)
                  }}
                >
                  {preview && <img src={preview} alt="" loading="lazy" />}
                  {image.title}
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <div role="status">{emptyMessage}</div>
      )}
    </section>
  )
  return <AdaptiveHeight>{gallery}</AdaptiveHeight>
}
