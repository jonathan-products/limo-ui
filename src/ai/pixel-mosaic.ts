import { useEffect, useRef } from "react"

export type PixelResolveStyle = "dissolve" | "sweep"

interface MosaicOptions {
  active: boolean
  image?: HTMLImageElement
  previous?: HTMLImageElement
  pixelSize: number
  resolve: PixelResolveStyle
  onRevealed: (image: HTMLImageElement) => void
}

const breakDuration = 240
const revealDuration = 500
const frameInterval = 1000 / 30

function cover(context: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const cropWidth = width / scale
  const cropHeight = height / scale
  context.drawImage(
    image,
    (image.naturalWidth - cropWidth) / 2,
    (image.naturalHeight - cropHeight) / 2,
    cropWidth,
    cropHeight,
    0,
    0,
    width,
    height,
  )
}

function cellOrder(column: number, row: number) {
  return ((Math.imul(column + 47, 0x1f123bb5) ^ Math.imul(row + 89, 0x5f356495)) >>> 0) / 2 ** 32
}

function paint(
  context: CanvasRenderingContext2D,
  palette: CSSStyleDeclaration,
  width: number,
  height: number,
  time: number,
  options: { size: number; image?: HTMLImageElement; progress: number; sweep: boolean },
) {
  const { size, image, progress, sweep } = options
  const background = palette.backgroundColor
  const accent = palette.color
  context.fillStyle = background
  context.fillRect(0, 0, width, height)
  if (image?.naturalWidth && image.naturalHeight) cover(context, image, width, height)
  const columns = Math.ceil(width / size)
  const rows = Math.ceil(height / size)
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const order = cellOrder(column, row)
      const threshold = sweep ? (0.8 * (column / columns + row / rows)) / 2 + 0.2 * order : order
      if (image && threshold < progress) continue
      const x = column * size
      const y = row * size
      if (image) {
        context.fillStyle = background
        context.fillRect(x, y, size, size)
      }
      context.fillStyle = accent
      context.globalAlpha = 0.08 + 0.31 * order + 0.06 * Math.sin(time / 290 + order * 20 + column)
      context.fillRect(x, y, size, size)
      context.globalAlpha = 1
    }
  }
}

export function usePixelMosaic({ active, image, previous, pixelSize, resolve, onRevealed }: MosaicOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playback = useRef({
    previous,
    breaking: 0,
    breakFrom: 1,
    breakSweep: false,
    image,
    revealing: 0,
    sweep: resolve === "sweep",
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) {
      playback.current = {
        previous: undefined,
        breaking: 0,
        breakFrom: 1,
        breakSweep: false,
        image: undefined,
        revealing: 0,
        sweep: false,
      }
      return
    }
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    const context = canvas.getContext("2d")
    if (!context) {
      if (image) onRevealed(image)
      return
    }
    let disposed = false
    let frame = 0
    let lastFrame: number | undefined
    let visible = !window.IntersectionObserver
    const progress = playback.current
    if (progress.previous !== previous) {
      const interruptingReveal = previous !== undefined && previous === progress.image
      progress.previous = previous
      progress.breakFrom = interruptingReveal ? progress.revealing / revealDuration : 1
      progress.breakSweep = interruptingReveal && progress.sweep
      progress.breaking = 0
    }
    if (progress.image !== image) {
      progress.image = image
      progress.revealing = 0
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      lastFrame = undefined
    }

    function draw(time: number) {
      if (disposed) return
      frame = 0
      if (!canvas || !context) return
      if (lastFrame !== undefined && time - lastFrame < frameInterval - 1) {
        schedule()
        return
      }
      const elapsed = lastFrame === undefined ? 0 : Math.min(time - lastFrame, 50)
      lastFrame = time

      if (previous && progress.breaking < breakDuration) {
        progress.breaking = Math.min(breakDuration, progress.breaking + elapsed)
      } else if (image) {
        progress.revealing = Math.min(revealDuration, progress.revealing + elapsed)
      }
      if (progress.revealing >= revealDuration) {
        canvas.removeAttribute("data-painted")
        if (image) onRevealed(image)
        return
      }

      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (width > 0 && height > 0) {
        const scale = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(width, height))
        const backingWidth = Math.max(1, Math.round(width * scale))
        const backingHeight = Math.max(1, Math.round(height * scale))
        if (canvas.width !== backingWidth) canvas.width = backingWidth
        if (canvas.height !== backingHeight) canvas.height = backingHeight
        context.setTransform(backingWidth / width, 0, 0, backingHeight / height, 0, 0)
        const breaking = previous && progress.breaking < breakDuration
        paint(context, getComputedStyle(canvas), width, height, time, {
          size: Math.max(pixelSize, Math.ceil(Math.sqrt((width * height) / 1800))),
          image: breaking ? previous : image,
          progress: breaking
            ? progress.breakFrom * (1 - progress.breaking / breakDuration)
            : progress.revealing / revealDuration,
          sweep: breaking ? progress.breakSweep : resolve === "sweep",
        })
        if (!breaking) progress.sweep = resolve === "sweep"
        if (!canvas.hasAttribute("data-painted")) canvas.setAttribute("data-painted", "")
      }
      schedule()
    }

    function schedule() {
      if (
        !disposed &&
        !frame &&
        visible &&
        !document.hidden &&
        !motion?.matches &&
        progress.revealing < revealDuration
      ) {
        frame = requestAnimationFrame(draw)
      }
    }

    function sync() {
      if (disposed) return
      if (motion?.matches) {
        stop()
        canvas?.removeAttribute("data-painted")
        if (image) {
          progress.revealing = revealDuration
          onRevealed(image)
        }
      } else if (!visible || document.hidden) stop()
      else schedule()
    }

    const observer = window.IntersectionObserver
      ? new IntersectionObserver(([entry]) => {
          visible = Boolean(entry?.isIntersecting)
          sync()
        })
      : undefined
    observer?.observe(canvas)
    document.addEventListener("visibilitychange", sync)
    const modernMotionListener = typeof motion?.addEventListener === "function"
    if (modernMotionListener) motion?.addEventListener("change", sync)
    else motion?.addListener?.(sync)
    sync()

    return () => {
      disposed = true
      observer?.disconnect()
      document.removeEventListener("visibilitychange", sync)
      if (modernMotionListener) motion?.removeEventListener("change", sync)
      else motion?.removeListener?.(sync)
      stop()
    }
  }, [active, image, previous, pixelSize, resolve, onRevealed])

  return canvasRef
}
