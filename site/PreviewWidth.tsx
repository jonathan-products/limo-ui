import { useEffect, useRef, useState, type RefObject } from "react"
import { MoveHorizontal, RotateCcw } from "lucide-react"
import { Button, Popover } from "@limo-ui/react"
import { useLocale, type Locale } from "./i18n"

const en = { resize: "Resize preview", reset: "Reset width" }
const copy = {
  en,
  "zh-CN": { resize: "调整预览宽度", reset: "恢复默认宽度" },
} satisfies Record<Locale, typeof en>

function usePreviewSize(stage: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(0)
  const [limit, setLimit] = useState(0)
  const preview = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const frame = stage.current
    const demo = frame?.querySelector<HTMLElement>(":scope > .preview")
    if (!frame || !demo) return
    preview.current = demo
    const measure = () => {
      const style = getComputedStyle(frame)
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      setLimit(Math.max(0, Math.floor(frame.getBoundingClientRect().width - padding)))
      setWidth(Math.round(demo.getBoundingClientRect().width))
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(demo)
    return () => observer.disconnect()
  }, [stage])

  // Leave the example mounted and let its existing CSS supply the natural width on reset.
  function resize(next?: number) {
    const demo = preview.current
    if (!demo) return
    if (next == null) demo.style.removeProperty("--demo-width")
    else demo.style.setProperty("--demo-width", next + "px")
    setWidth(next ?? Math.round(demo.getBoundingClientRect().width))
  }
  return { width, limit, resize }
}

export function PreviewWidth({ stage }: { stage: RefObject<HTMLDivElement | null> }) {
  const { locale, t } = useLocale()
  const labels = copy[locale]
  const { width, limit, resize } = usePreviewSize(stage)
  const range = useRef<HTMLInputElement>(null)
  const value = width ? width + "px" : "—"
  return (
    <Popover
      className="preview-width-popup"
      align="end"
      side="top"
      initialFocus={range}
      title={
        <>
          {t("Preview width")}
          <span aria-hidden>{value}</span>
        </>
      }
      trigger={
        <button
          className="site-btn preview-width-trigger"
          type="button"
          title={labels.resize}
          aria-label={labels.resize}
          aria-description={value}
        >
          <MoveHorizontal size={16} aria-hidden />
          <span>{value}</span>
        </button>
      }
    >
      <input
        ref={range}
        type="range"
        aria-label={t("Preview width")}
        aria-valuetext={value}
        min={Math.min(224, limit)}
        max={limit}
        value={Math.min(width, limit)}
        onKeyDown={(event) => {
          // Some native ranges reverse the track in RTL but keep LTR arrow increments.
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
          const input = event.currentTarget
          if (getComputedStyle(input).direction !== "rtl") return
          event.preventDefault()
          const delta = event.key === "ArrowLeft" ? 1 : -1
          const next = Math.max(Number(input.min), Math.min(limit, input.valueAsNumber + delta))
          if (next !== input.valueAsNumber) resize(next)
        }}
        onChange={(event) => resize(event.currentTarget.valueAsNumber)}
      />
      <Button variant="secondary" size="sm" onClick={() => resize()}>
        <RotateCcw size={14} aria-hidden />
        {labels.reset}
      </Button>
    </Popover>
  )
}
