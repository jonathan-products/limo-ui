import { useLayoutEffect, useRef, useState } from "react"
import { Preview } from "./Preview"
import type { Entry } from "./catalog"

export default function ScaledPreview({ item, defer = false }: { item: Entry; defer?: boolean }) {
  const frame = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [visible, setVisible] = useState(() => !defer || typeof IntersectionObserver === "undefined")

  useLayoutEffect(() => {
    const element = frame.current
    if (visible || !element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "450px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [visible])

  useLayoutEffect(() => {
    const outer = frame.current
    const inner = content.current
    if (!outer || !inner || typeof ResizeObserver === "undefined") return
    function measure() {
      if (!outer || !inner) return
      const width = inner.offsetWidth
      const height = inner.offsetHeight
      if (!width || !height) return
      const next = Math.min(1, outer.clientWidth / width, outer.clientHeight / height)
      setScale((previous) => (Math.abs(previous - next) < 0.005 ? previous : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div className="scaled-preview" ref={frame}>
      {visible && (
        <div
          className="scaled-preview-content"
          ref={content}
          style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
        >
          <Preview item={item} />
        </div>
      )}
    </div>
  )
}
