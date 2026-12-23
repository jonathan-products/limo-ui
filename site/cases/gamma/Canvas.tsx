import { memo, useLayoutEffect, useRef } from "react"
import { Orbit } from "lucide-react"
import { Observatory } from "./Observatory"
import type { Locale } from "../../i18n"
import { runs, value, type Card, type Palette } from "./deck"
import { words } from "./words"
import "./canvas.css"

interface Props {
  card: Card
  palette: Palette
  index: number
  locale: Locale
  current?: boolean
}
export const Canvas = memo(function Canvas({ card, palette, index, locale, current }: Props) {
  const t = words[locale]
  const text = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const box = text.current
    if (!box) return
    function fit() {
      if (!box?.clientHeight) return
      box.style.removeProperty("--fit")
      let size = 1
      while (
        (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) &&
        size > 0.32
      ) {
        size -= 0.07
        box.style.setProperty("--fit", String(size))
      }
    }
    fit()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [card, locale])
  return (
    <span
      className="pr-slide"
      lang={locale}
      dir="ltr"
      data-testid={current ? "pr-current" : undefined}
      data-layout={card.layout}
      data-palette={palette}
    >
      <span className="pr-art">
        <Observatory palette={palette} scene={card.scene} />
      </span>
      <span className="pr-kicker">
        <Orbit />
        {card.custom ? "Prism" : t.series}
      </span>
      <span className="pr-copy" ref={text}>
        <span className="pr-slide-title">{value(card.title, locale)}</span>
        <span className="pr-slide-text">
          {runs(card, locale).map((run, i) => (
            <span
              key={i}
              style={{
                fontWeight: run.marks?.includes("bold") ? 700 : undefined,
                fontStyle: run.marks?.includes("italic") ? "italic" : undefined,
                textDecoration: run.marks?.includes("underline") ? "underline" : undefined,
              }}
            >
              {run.text}
            </span>
          ))}
        </span>
      </span>
      <span className="pr-folio">
        <b>{String(index + 1).padStart(2, "0")}</b>
        <span />
        {card.custom ? t.presentation : t.heading}
      </span>
    </span>
  )
})
