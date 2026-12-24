import { Button } from "@limo-ui/react"
import {
  ChevronLeft,
  ChevronRight,
  Focus,
  Hand,
  Maximize,
  MessageCirclePlus,
  Minus,
  MousePointer2,
  Plus,
} from "lucide-react"
import { useLayoutEffect, useRef, useState, type MouseEvent, type KeyboardEvent } from "react"
import { Artwork, foreground } from "./Artwork"
import {
  archived,
  clamp,
  fit,
  frameSet,
  gutter,
  H,
  locate,
  project,
  transform,
  W,
  type Anchor,
  type Design,
  type Frame,
  type Layer,
  type LayerId,
  type Pin,
  type Point,
  type View,
} from "./model"
import type { Words } from "./words"

type Tool = "pointer" | "move" | "pinTool"
type Props = {
  w: Words
  frame: Frame
  id: LayerId
  designs: Record<Frame, Design>
  before: boolean
  active?: Pin
  draft?: Anchor
  navigation: number
  choose: (frame: Frame, id: LayerId) => void
  comment: (frame: Frame, anchor: Anchor, pin?: Pin) => void
  step: (direction: number) => void
}
function Surface({
  item,
  frame,
  w,
  selected,
  onChoose,
  onReveal,
}: {
  item: Layer
  frame: Frame
  w: Words
  selected: boolean
  onChoose: (e: MouseEvent<HTMLButtonElement>) => void
  onReveal: () => void
}) {
  return (
    <button
      type="button"
      data-item={item.id}
      aria-label={item.id === "canvas" ? w[frame] : w[item.id]}
      aria-pressed={selected}
      className="fg-layer"
      style={{
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
        backgroundColor: item.fill,
        borderRadius: item.radius,
        color: foreground(item.fill),
      }}
      onClick={onChoose}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) onReveal()
      }}
    >
      <span className="fg-content" aria-hidden>
        <Artwork layer={item} frame={frame} w={w} />
      </span>
      {selected && (
        <>
          <i />
          <i />
          <i />
          <i />
          <span aria-hidden className="fg-measure">
            {item.width} × {item.height}
          </span>
        </>
      )}
    </button>
  )
}
function camera(width: number, height: number, frames: Frame[], frame: Frame, all: boolean) {
  const count = all ? frames.length : 1
  const gap = gutter(width)
  const scale = fit(width, height, count)
  const left = all ? 0 : frames.indexOf(frame) * (W + gap)
  return {
    scale,
    x: (width - (count * (W + gap) - gap) * scale) / 2 - left * scale,
    y: (height - H * scale) / 2 - 3,
  }
}
export function Artboards({
  w,
  frame,
  id,
  designs,
  before,
  active,
  draft,
  navigation,
  choose,
  comment,
  step,
}: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const frames = frameSet(frame)
  const [size, resize] = useState({ width: 850, height: 790 })
  const [tool, setTool] = useState<Tool>("pointer")
  const [custom, setCustom] = useState<View>()
  const drag = useRef<{ point: Point; view: View; id: number } | undefined>(undefined)
  const [moving, setMoving] = useState(false)
  const { width, height } = size
  const gap = gutter(width)
  const center = { x: width / 2, y: height / 2 }
  const view = custom ?? camera(width, height, frames, frame, width >= 615)
  useLayoutEffect(() => {
    const root = panel.current!
    function measure() {
      if (root.clientWidth && root.clientHeight) {
        resize({ width: root.clientWidth, height: root.clientHeight })
        setCustom(undefined)
      }
    }
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    setCustom(undefined)
    setTool("pointer")
  }, [navigation])
  useLayoutEffect(() => {
    if (before) setTool("pointer")
  }, [before])
  function bound(next: View) {
    const { scale } = next,
      span = (frames.length * (W + gap) - gap) * scale
    return {
      ...next,
      x: clamp(next.x, 64 - span, width - 64),
      y: clamp(next.y, 64 - H * scale, height - 90),
    }
  }
  function zoom(multiplier: number) {
    setCustom(bound(transform(view, center, view.scale * multiplier)))
  }
  function key(event: KeyboardEvent) {
    const delta: Record<string, Point> = {
      ArrowUp: { x: 0, y: 48 },
      ArrowDown: { x: 0, y: -48 },
      ArrowLeft: { x: 48, y: 0 },
      ArrowRight: { x: -48, y: 0 },
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const k = event.key.toLowerCase()
    if (k === "escape" || k === "v") setTool("pointer")
    else if (k === "h") setTool("move")
    else if (k === "c" && !before) setTool("pinTool")
    else if (k === "+" || k === "=") zoom(1.25)
    else if (k === "-") zoom(0.8)
    else if (k === "0") setCustom(camera(width, height, frames, frame, true))
    else if (event.key in delta) {
      const d = delta[event.key]
      setCustom(bound({ ...view, x: view.x + d.x, y: view.y + d.y }))
    } else return
    event.preventDefault()
  }
  function press(e: MouseEvent<HTMLButtonElement>, target: Frame, item: Layer) {
    if (tool === "pinTool" && !before) {
      const rect = e.currentTarget.getBoundingClientRect()
      const p =
        e.detail && rect.width
          ? project(item, {
              x: item.x + (e.clientX - rect.left) / view.scale,
              y: item.y + (e.clientY - rect.top) / view.scale,
            })
          : { x: 0.5, y: 0.5 }
      comment(target, { target: item.id, ...p })
      setTool("pointer")
    } else if (tool === "pointer" || e.detail === 0) choose(target, item.id)
  }
  function draw(target: Frame, index: number) {
    const doc = designs[target]
    const offset = index * (W + gap)
    const here = frame === target
    const pins = doc.pins.filter((pin) => !pin.resolved || (here && active?.id === pin.id))
    function reveal() {
      const x = view.x + offset * view.scale
      if (x < 0 || x + W * view.scale > width || view.y < 0 || view.y + H * view.scale > height)
        setCustom(camera(width, height, frames, target, false))
    }
    function place(pin: Anchor) {
      const point = locate(
        doc.layers.find((l) => l.id === pin.target)!,
        pin,
      )
      return { left: point.x, top: point.y }
    }
    return (
      <div
        key={target}
        className="fg-board"
        role="group"
        aria-label={w[target]}
        data-frame={target}
        data-current={here}
        style={{ left: offset, width: W, height: H }}
      >
        <span aria-hidden className="fg-caption">
          {index === 0 ? "01" : "02"} / {w[target]}
        </span>
        {doc.layers.map((layer) => (
          <Surface
            key={layer.id}
            item={before ? archived(target, layer.id) : layer}
            frame={target}
            w={w}
            selected={here && layer.id === id}
            onReveal={reveal}
            onChoose={(e) => press(e, target, layer)}
          />
        ))}
        {!before &&
          pins.map((pin) => (
            <button
              key={pin.id}
              className="fg-pin"
              aria-label={w.pin + " " + pin.id + " · " + w[pin.target]}
              aria-pressed={here && pin.id === active?.id}
              style={place(pin)}
              onClick={() => comment(target, pin, pin)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) reveal()
              }}
            >
              {pin.id}
            </button>
          ))}
        {!before && here && draft && (
          <span className="fg-pin fg-preview-pin" style={place(draft)}>
            +
          </span>
        )}
      </div>
    )
  }
  const icon = (
    key: keyof Words,
    child: React.ReactNode,
    run: () => void,
    disabled = false,
    selected?: boolean,
  ) => (
    <Button
      key={key}
      className="fg-control"
      aria-pressed={selected}
      variant="ghost"
      size="sm"
      iconOnly
      aria-label={w[key]}
      title={w[key]}
      disabled={disabled}
      onClick={run}
    >
      {child}
    </Button>
  )
  return (
    <div className="fg-viewport" ref={panel} onKeyDown={key}>
      <div
        tabIndex={0}
        role="region"
        aria-label={w.board}
        data-tool={tool}
        data-moving={moving}
        className="fg-pan"
        onPointerDown={(e) => {
          if (tool !== "move" || !e.isPrimary) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { id: e.pointerId, view, point: { x: e.clientX, y: e.clientY } }
          setMoving(true)
        }}
        onPointerMove={(e) => {
          const start = drag.current
          if (start?.id === e.pointerId)
            setCustom(
              bound({
                ...start.view,
                x: start.view.x + e.clientX - start.point.x,
                y: start.view.y + e.clientY - start.point.y,
              }),
            )
        }}
        onLostPointerCapture={() => {
          drag.current = undefined
          setMoving(false)
        }}
      >
        <div
          className="fg-plane"
          style={
            {
              transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.scale + ")",
              "--fg-inverse": 1 / view.scale,
            } as React.CSSProperties
          }
        >
          {frames.map(draw)}
        </div>
      </div>
      <div className="fg-nav">
        {frames.length > 1 && icon("previous", <ChevronLeft />, () => step(-1))}
        <strong>
          {width < 615 && frames.length > 1 ? "0" + (frames.indexOf(frame) + 1) + " / " : ""}
          {w[frame]}
        </strong>
        {frames.length > 1 && icon("next", <ChevronRight />, () => step(1))}
        <span>{before ? "V1" : "V2"}</span>
      </div>
      <div className="fg-tools" role="group" aria-label={w.tools}>
        {tool !== "pointer" && (
          <span className="fg-tip" role="status">
            {tool === "move" ? w.grabHint : w.pinHint}
          </span>
        )}
        {icon("pointer", <MousePointer2 />, () => setTool("pointer"), false, tool === "pointer")}
        {icon("move", <Hand />, () => setTool("move"), false, tool === "move")}
        {icon("pinTool", <MessageCirclePlus />, () => setTool("pinTool"), before, tool === "pinTool")}
        <i />
        {icon("zoomOut", <Minus />, () => zoom(0.8), view.scale <= 0.2)}
        <button
          type="button"
          title={w.resetView}
          aria-label={w.resetView}
          onClick={() => setCustom(bound(transform(view, center, 1)))}
        >
          {Math.round(view.scale * 100)}%
        </button>
        {icon("zoomIn", <Plus />, () => zoom(1.25), view.scale >= 2.5)}
        {icon("fit", <Maximize />, () => setCustom(camera(width, height, frames, frame, true)))}
        {icon("center", <Focus />, () => setCustom(camera(width, height, frames, frame, false)))}
      </div>
    </div>
  )
}
