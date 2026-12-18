import { useEffect, useRef } from "react"

// Each row is a cross-section of the same folded sheet of dots.
function drawWave(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!width || !height) return
  const scale = Math.min(3, Math.max(2, window.devicePixelRatio))
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.fillStyle = getComputedStyle(canvas).color
  const cols = Math.round(width / 5)
  for (let j = 0; j < 38; j++) {
    const v = j / 37
    for (let i = 0; i < cols; i++) {
      const u = i / cols
      const spread = Math.exp(-((u - 0.62) ** 2) * 8)
      const phase = 10.5 * u - v * 2.85
      const x = u * width + (v - 0.5) * 66 * Math.sin(phase * 0.6)
      const y =
        height *
        (0.57 +
          (0.04 + spread * 0.18) * Math.sin(phase) +
          0.18 * (v - 0.5) +
          0.11 * Math.cos(u * 12 + v * 3.3) -
          0.1 * u)
      const shape = Math.max(0, Math.sin(Math.PI * u)) ** 1.7
      ctx.globalAlpha = shape * (0.28 + 0.59 * Math.sin(v * 2.3 + 0.1))
      ctx.beginPath()
      ctx.arc(x, y, 0.48 + 0.54 * shape + 0.14 * Math.cos(phase), 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
export default function Wave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const resize = new ResizeObserver(() => drawWave(canvas))
    resize.observe(canvas)
    const observer = new MutationObserver(() => drawWave(canvas))
    observer.observe(document.documentElement, { attributes: true })
    return () => {
      resize.disconnect()
      observer.disconnect()
    }
  }, [])
  return <canvas ref={ref} className="wave" aria-hidden="true" />
}
