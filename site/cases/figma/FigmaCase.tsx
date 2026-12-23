import { AdaptiveHeight, Button, DockablePanel, Drawer, TreeView } from "@limo-ui/react"
import { useLayoutEffect, useRef, useState } from "react"
import {
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Component,
  File,
  Frame as FrameIcon,
  Image,
  Layers,
  MessageCircle,
  PanelRight,
  RectangleHorizontal,
  Type,
} from "lucide-react"
import { type Locale, useLocale } from "../../i18n"
import { Artboards } from "./Artboards"
import { Inspector, type Tab } from "./Inspector"
import {
  apply,
  archived,
  defaults,
  frameSet,
  initial,
  type Anchor,
  type Change,
  type Design,
  type Frame,
  type LayerId,
  type Pin,
} from "./model"
import { words, type Words } from "./words"
import "./figma.css"
import "./canvas.css"

const icons = {
  canvas: FrameIcon,
  poster: Image,
  feature: Type,
  stats: ChartNoAxesColumn,
  details: RectangleHorizontal,
  map: Image,
  route: Type,
  climb: ChartNoAxesColumn,
  start: RectangleHorizontal,
  speed: Type,
  intervals: ChartNoAxesColumn,
  finish: RectangleHorizontal,
}
const load = () => ({ detail: initial("detail"), explore: initial("explore"), ride: initial("ride") })
function LayersPanel({
  w,
  designs,
  frame,
  id,
  expanded,
  expand,
  visit,
}: {
  w: Words
  designs: Record<Frame, Design>
  frame: Frame
  id: LayerId
  expanded: string[]
  expand: (ids: string[]) => void
  visit: (frame: Frame, id: LayerId) => void
}) {
  const tree = frameSet(frame).map((target) => ({
    id: target,
    label: w[target],
    icon: <FrameIcon size={15} />,
    children: designs[target].layers.slice(1).map((l) => {
      const Icon = icons[l.id]
      return { id: target + "-" + l.id, label: w[l.id], icon: <Icon size={15} /> }
    }),
  }))
  return (
    <nav className="fg-layers" aria-label={w.layers}>
      <h3>{w.pages}</h3>
      {(["detail", "ride"] as const).map((page) => (
        <button
          type="button"
          key={page}
          aria-pressed={(frame === "ride") === (page === "ride")}
          onClick={() => visit(page, defaults[page])}
        >
          <File size={15} />
          {page === "ride" ? w.live : w.home}
          {(frame === "ride") === (page === "ride") && <Check size={14} />}
        </button>
      ))}
      <h3>{w.layers}</h3>
      <AdaptiveHeight>
        <TreeView
          label={w.layers}
          items={tree}
          expandedIds={expanded}
          onExpandedChange={expand}
          selectedId={id === "canvas" ? frame : frame + "-" + id}
          onItemActivate={(key) => {
            const [target, layer] = key.split("-")
            visit(target as Frame, (layer ?? "canvas") as LayerId)
          }}
        />
      </AdaptiveHeight>
    </nav>
  )
}
function useCompact() {
  const root = useRef<HTMLDivElement>(null)
  const [compact, resize] = useState(false)
  useLayoutEffect(() => {
    const el = root.current!
    function measure() {
      if (el.clientWidth) resize(el.clientWidth < 960)
    }
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { root, compact }
}
export function FigmaCase({ locale }: { locale?: Locale } = {}) {
  const language = useLocale()
  const w = words[locale ?? language.locale]
  const { root, compact } = useCompact()
  const [designs, store] = useState(load)
  const [frame, setFrame] = useState<Frame>("detail")
  const [selections, select] = useState(defaults)
  const [expanded, expand] = useState<string[]>(["explore", "detail", "ride"])
  const [drawer, show] = useState<"layers" | "inspector">()
  const [open, dock] = useState(true)
  const [navigation, refresh] = useState(0)
  const [tab, setTab] = useState<Tab>("design")
  const [before, version] = useState(false)
  const [focus, pin] = useState<number>()
  const [anchor, mark] = useState<Anchor>()
  const [pending, remember] = useState<Record<string, Anchor | undefined>>({})
  const [drafts, write] = useState<Record<string, string>>({})
  const doc = designs[frame],
    id = selections[frame]
  const active = tab === "comments" ? doc.pins.find((p) => p.id === focus) : undefined
  const layer = doc.layers.find((l) => l.id === id)!
  const targetKey = frame + "-" + id
  function edit(text: string) {
    if (anchor) remember((old) => ({ ...old, [targetKey]: text ? anchor : undefined }))
    write((prev) => ({ ...prev, [draftKey]: text }))
  }
  const draftKey = [
    frame,
    tab,
    tab === "review"
      ? "feedback"
      : (active?.id ?? (anchor && [anchor.target, anchor.x, anchor.y].join(":"))),
  ].join("-")
  const frames = frameSet(frame)
  useLayoutEffect(() => {
    if (!compact) show(undefined)
  }, [compact])
  function choose(target: Frame, item: LayerId) {
    select((prev) => ({ ...prev, [target]: item }))
    setFrame(target)
    expand((prev) => (prev.includes(target) ? prev : [...prev, target]))
    mark(undefined)
    pin(undefined)
    if (tab === "comments") {
      setTab("design")
      version(false)
    }
  }
  function visit(target: Frame, item: LayerId) {
    choose(target, item)
    show(undefined)
    refresh((i) => i + 1)
  }
  function panel() {
    if (compact) show("inspector")
    else dock(true)
  }
  function section(next: Tab) {
    setTab(next)
    version(false)
    if (next === "comments") {
      if (tab === "comments" && (active || anchor)) return panel()
      const saved = pending[targetKey]
      if (saved) return comment(frame, saved)
      const note =
        doc.pins.find((p) => p.target === id && !p.resolved) ??
        doc.pins.find((p) => !p.resolved) ??
        doc.pins.find((p) => p.target === id) ??
        doc.pins[0]
      if (note) {
        choose(frame, note.target)
        refresh((i) => i + 1)
      }
      setTab("comments")
      pin(note?.id)
    } else {
      mark(undefined)
      pin(undefined)
    }
    panel()
  }
  function comment(target: Frame, point: Anchor, note?: Pin) {
    choose(target, point.target)
    version(false)
    setTab("comments")
    pin(note?.id)
    mark(note ? undefined : point)
    panel()
  }
  function send(action: Change) {
    const next = apply(doc, action)
    store((prev) => ({ ...prev, [frame]: next }))
    if (action.type === "comment") {
      pin(next.pins.length)
      mark(undefined)
    }
  }
  const inspector = (
    <Inspector
      {...{ w, doc, layer, tab, active, anchor, send, before, version, section }}
      text={drafts[draftKey] ?? ""}
      edit={edit}
      begin={(point, note) => {
        if (point) {
          comment(frame, point, note)
          refresh((i) => i + 1)
        } else {
          edit("")
          mark(undefined)
          pin(doc.pins.find((p) => p.target === id)?.id)
        }
      }}
      choose={(item) => {
        choose(frame, item)
        refresh((i) => i + 1)
      }}
    />
  )
  const layers = <LayersPanel {...{ w, designs, frame, id, expanded, expand, visit }} />
  const stage = (
    <Artboards
      {...{ w, frame, id, designs, before, active, choose, navigation, comment }}
      draft={anchor}
      step={(direction) => {
        const next = frames[(frames.indexOf(frame) + direction + frames.length) % frames.length]
        visit(next, selections[next])
      }}
    />
  )
  return (
    <div className="fg-case" ref={root}>
      <header>
        {compact ? (
          <Button iconOnly size="sm" variant="ghost" aria-label={w.layers} onClick={() => show("layers")}>
            <Layers />
          </Button>
        ) : (
          <span className="fg-mark">
            <Component size={21} />
          </span>
        )}
        <div className="fg-file">
          <strong>Switchline</strong>
          <ChevronRight size={14} />
          {w.file}
        </div>
        <span className="fg-decision" role="status" data-decision={doc.decision}>
          {w[doc.decision]}
        </span>
        <Button
          variant="ghost"
          size="sm"
          aria-label={w.comments}
          title={w.comments}
          onClick={() => section("comments")}
        >
          <MessageCircle />
          {doc.pins.filter((p) => !p.resolved).length}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={w.inspector}
          title={w.inspector}
          onClick={() => section("design")}
        >
          <PanelRight />
        </Button>
        <Button size="sm" className="fg-review-btn" onClick={() => section("review")}>
          {w.review}
        </Button>
      </header>
      <div className="fg-layout">
        {!compact && layers}
        {compact ? (
          stage
        ) : (
          <DockablePanel
            className="fg-dock"
            label={w.inspector}
            primary={stage}
            open={open}
            onOpenChange={dock}
            defaultMode="docked"
            panelWidth={304}
            closeOnEscape
          >
            {inspector}
          </DockablePanel>
        )}
      </div>
      <footer>
        <span>{w.local}</span>
        {tab === "review" && (
          <Button size="sm" variant="ghost" aria-label={w.compareLabel} onClick={() => version(!before)}>
            {before ? "V1" : "V2"} ⇄
          </Button>
        )}
        <button type="button" aria-label={w.layer} onClick={() => section("design")}>
          <i style={{ background: before ? archived(frame, id).fill : layer.fill }} />
          {w[id]}
          <ChevronRight size={14} />
        </button>
      </footer>
      <Drawer
        side="left"
        open={compact && drawer === "layers"}
        title={w.layers}
        className="fg-drawer"
        onOpenChange={(next) => {
          if (!next) show(undefined)
        }}
      >
        {layers}
      </Drawer>
      <Drawer
        open={compact && drawer === "inspector"}
        title={
          <>
            {w.inspector}
            <span className="fg-context">
              {" "}
              / {w[id]} · {before ? "V1" : "V2"}
            </span>
          </>
        }
        className="fg-drawer"
        onOpenChange={(next) => {
          if (!next) show(undefined)
        }}
      >
        {inspector}
      </Drawer>
    </div>
  )
}
