import { useLocale } from "./i18n"
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react"
import {
  Bell,
  Check,
  ChevronDown,
  Columns3,
  Expand,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react"
import { Button, Drawer, Switch, AnimatedText, Slider, DropdownMenu } from "@limo-ui/react"
import { catalog } from "./catalog"
import { AdaptiveHeight } from "../src/AdaptiveHeight"
import { Preview } from "./Gallery"
import { Editor, curves, type Feel, type ThemeSettings } from "./theme"
import { usePanelTransition } from "./navigationMotion"
import Wave from "./Wave"

export const presets = [
  {
    name: "Soft",
    feel: "Gentle",
    rounding: 1.25,
    unit: 4,
    speed: 1,
    elevation: 1,
    description: "Soft edges, balanced spacing and a gentle spring.",
  },
  {
    name: "Precise",
    feel: "Quick",
    rounding: 0.75,
    unit: 3.5,
    speed: 0.75,
    elevation: 0.5,
    description: "Tighter spacing, slim borders and a quick settle.",
  },
  {
    name: "Fluid",
    feel: "Bouncy",
    rounding: 1.75,
    unit: 4.5,
    speed: 1.25,
    elevation: 1.5,
    description: "Rounder shapes, roomy controls and a deeper bounce.",
  },
] as const
const demos = [
  { name: "AI Chat", id: "AIChat", hint: "Type two lines, attach a file or stop a reply." },
  {
    name: "Preferences",
    id: "Preferences",
    hint: "Toggle alerts to resize the panel. Try switching back mid-animation.",
  },
  {
    name: "Multi-step Form",
    id: "MultiStepForm",
    hint: "Move back and forth. Try submitting an empty workspace name.",
  },
  { name: "AI Task", id: "AITask", hint: "Expand a step, then pause and resume the task." },
  {
    name: "Team Access",
    id: "TeamAccess",
    hint: "Change a role or invite a teammate. Narrow the panel to test long names.",
  },
  {
    name: "Animated Text",
    id: "AnimatedText",
    hint: "Replay the text reveal. Hover or focus the button to roll its label.",
  },
]
const comparisonDemos = [
  ...demos,
  { name: "Workflow Surface", id: "WorkflowSurface", hint: "Move a card and connect Draft to Publish." },
]
const Sync = createContext<boolean | undefined>(undefined)
type Demo = (typeof demos)[number]
type Preset = (typeof presets)[number]
function Preferences({ feel, speed }: { feel: Feel; speed: number }) {
  const { t, text } = useLocale()
  const card = useRef<HTMLDivElement>(null)
  const release = useRef(0)
  useEffect(() => () => cancelAnimationFrame(release.current), [])
  function startResize() {
    cancelAnimationFrame(release.current)
    card.current?.setAttribute("data-limo-resizing", "")
  }
  function finishResize() {
    // Keep the frame at natural height through the last spring sample and observer flush.
    release.current = requestAnimationFrame(() => {
      release.current = requestAnimationFrame(() => card.current?.removeAttribute("data-limo-resizing"))
    })
  }
  const [enabled, setEnabled] = useState(true)
  const synced = useContext(Sync)
  useEffect(() => {
    if (synced !== undefined) setEnabled(synced)
  }, [synced])
  const [volume, setVolume] = useState(68)
  const [label, setLabel] = useState("Mentions")
  const reduce = useReducedMotion()
  const transition =
    reduce || !speed
      ? { duration: 0 }
      : { type: "spring" as const, stiffness: 425 / (speed * speed), damping: curves[feel].damping / speed }
  return (
    <div className="pref-card" ref={card}>
      <div className="pref-title">
        <Bell size={17} />
        <strong>{t("Notifications")}</strong>
        <Switch aria-label={t("Notifications")} checked={enabled} onCheckedChange={setEnabled} />
      </div>
      <AnimatePresence initial={false}>
        {enabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={transition}
            onAnimationStart={startResize}
            onAnimationComplete={finishResize}
            style={{ overflow: "clip", overflowClipMargin: "5px" }}
          >
            <div className="pref-body">
              <div className="pref-choice">
                {t("Notify me")}
                <DropdownMenu
                  align="end"
                  trigger={
                    <Button size="sm" variant="secondary">
                      {text(label)}
                      <ChevronDown className="limo-menu-chevron" size={13} />
                    </Button>
                  }
                  items={["All activity", "Mentions", "Direct messages"].map((id) => ({
                    id,
                    label: text(id),
                  }))}
                  onSelect={setLabel}
                />
              </div>
              <Slider
                label={
                  <span className="editor-label">
                    {t("Volume")} <span>{volume}%</span>
                  </span>
                }
                value={volume}
                onValueChange={setVolume}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
function Sample({ demo, feel, speed }: { demo: Demo; feel: Feel; speed: number }) {
  const { t } = useLocale()
  const [run, setRun] = useState(0)
  if (demo.id === "Preferences") return <Preferences feel={feel} speed={speed} />
  if (demo.id === "AnimatedText")
    return (
      <div className="word-demo">
        <p>
          <AnimatedText key={run} text={t("Great design is in the details.")} highlight={[t("details.")]} />
        </p>
        <Button
          variant="secondary"
          onClick={() => setRun((r) => r + 1)}
          aria-label={t("Replay animated text")}
        >
          <RotateCcw size={14} />
          <AnimatedText effect="roll" text={t("Replay")} alternate={t("Again")} />
        </Button>
      </div>
    )
  return <Preview item={catalog.find((item) => item.id === demo.id)!} />
}
function presetStyle(p: Preset): CSSProperties {
  return {
    "--limo-spring": curves[p.feel].spring,
    "--limo-ease": curves[p.feel].ease,
    "--limo-rounding": p.rounding,
    "--limo-speed": p.speed,
    "--limo-unit": p.unit + "px",
    "--limo-elevation": p.elevation,
  } as CSSProperties
}
function Frame({
  demo,
  preset,
  compare,
  theme,
}: {
  demo: Demo
  preset: Preset
  compare: boolean
  theme: ThemeSettings
}) {
  const { t, text, locale } = useLocale()
  const [reset, setReset] = useState(0)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const collapse = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setOpen(false)
    }
    window.addEventListener("keydown", collapse)
    return () => window.removeEventListener("keydown", collapse)
  }, [open])
  const body = (
    <div className="demo-inner">
      <AdaptiveHeight>
        <div key={reset}>
          <Sample
            demo={demo}
            feel={compare ? preset.feel : theme.values.feel}
            speed={compare ? preset.speed : theme.values.speed}
          />
        </div>
      </AdaptiveHeight>
    </div>
  )
  return (
    <motion.article
      layout="position"
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className="frame"
      data-expanded={open}
      data-style={preset.name}
      data-limo-theme={compare ? (theme.dark ? "dark" : "light") : undefined}
      style={compare ? presetStyle(preset) : undefined}
    >
      <div className="stage" data-ui="">
        {body}
        {!compare && (
          <button
            className="micro expand"
            aria-expanded={open}
            aria-label={
              locale === "zh-CN"
                ? `${open ? "收起" : "展开"} ${text(demo.name)}`
                : (open ? "Collapse " : "Expand ") + demo.name
            }
            title={t(open ? "Collapse preview" : "Expand preview")}
            onClick={() => setOpen(!open)}
          >
            {open ? <Minimize2 size={16} /> : <Maximize2 size={15} />}
          </button>
        )}
      </div>
      <div className="caption">
        <strong>{text(compare ? preset.name : demo.name)}</strong>
        <button
          className="micro"
          aria-label={locale === "zh-CN" ? `重置 ${text(demo.name)}` : "Reset " + demo.name}
          title={t("Reset demo")}
          onClick={() => setReset((n) => n + 1)}
        >
          <RotateCcw size={15} />
        </button>
      </div>
      {compare && <p>{text(preset.description)}</p>}
      {open && <p>{text(demo.hint)}</p>}
    </motion.article>
  )
}

function PresetSelect({ selected, choose }: { selected: string; choose: (p: Preset) => void }) {
  const { t, text } = useLocale()
  return (
    <div className="preset-bar" role="group" aria-label={t("Design style")}>
      <LayoutGroup>
        {presets.map((p) => (
          <button
            key={text(p.name)}
            aria-pressed={selected === p.name}
            className="site-btn"
            onClick={() => choose(p)}
          >
            {selected === p.name && (
              <motion.span
                layoutId="active"
                className="active-preset"
                transition={{ type: "spring", stiffness: 490, damping: 32 }}
              />
            )}
            <i data-shape={p.name} />
            {text(p.name)}
          </button>
        ))}
      </LayoutGroup>
    </div>
  )
}

export default function Playground({ theme }: { theme: ThemeSettings }) {
  const { t, text, locale } = useLocale()
  const [compare, setCompare] = useState(false)
  const [sample, setSample] = useState(demos[1])
  const [sync, setSync] = useState(true)
  const [width, setWidth] = useState(320)
  const previews = usePanelTransition<HTMLDivElement>(compare ? sample.id : "all", "lift")
  const selected = presets.find(
    (p) =>
      p.rounding === theme.values.rounding &&
      p.unit === theme.values.unit &&
      p.speed === theme.values.speed &&
      p.elevation === theme.values.elevation,
  )
  function choose(p: Preset) {
    theme.setValues({
      feel: p.feel,
      rounding: p.rounding,
      unit: p.unit,
      speed: p.speed,
      elevation: p.elevation,
      color: theme.values.color,
    })
    setCompare(false)
  }
  return (
    <main className="page playground" style={{ "--demo-width": width + "px" } as CSSProperties}>
      <div className="intro">
        <div>
          <p className="page-kicker">{t("Workspace")}</p>
          <h1>{t("Design playground")}</h1>
          <p className="subtitle">{t("Compare styles, resize components, and try each interaction.")}</p>
        </div>
        <Wave />
      </div>
      <div className="filters" id="playground-controls">
        {!compare ? (
          <PresetSelect selected={selected?.name ?? "Custom"} choose={choose} />
        ) : (
          <DropdownMenu
            trigger={
              <button className="site-btn bordered">
                {text(sample.name)} <ChevronDown className="limo-menu-chevron" size={15} />
              </button>
            }
            items={comparisonDemos.map((d) => ({
              id: d.id,
              label: text(d.name),
              onSelect: () => {
                setSample(d)
                setSync(true)
              },
            }))}
          />
        )}
        <div className="filter-actions">
          <label className="size-control" title={t("Resize previews")}>
            <MoveHorizontal size={16} />
            <input
              type="range"
              aria-label={t("Preview width")}
              min={224}
              max={364}
              step={4}
              value={width}
              onChange={(e) => setWidth(e.target.valueAsNumber)}
            />
            <span>{width}px</span>
          </label>
          <button
            aria-pressed={compare}
            className="site-btn bordered compare"
            onClick={() => {
              setCompare(!compare)
              setSync(true)
            }}
          >
            <Columns3 size={16} />
            {t("Compare")}
          </button>
          {compare && sample.id === "Preferences" && (
            <button className="site-btn bordered" onClick={() => setSync(!sync)}>
              <Play size={14} />
              {t("Play motion")}
            </button>
          )}
          {!compare && (
            <Drawer
              title={t("Customize")}
              description={t("Fine-tune the active style.")}
              trigger={
                <button className="site-btn bordered customize">
                  <SlidersHorizontal size={16} />
                  {t("Customize")}
                </button>
              }
            >
              <Editor theme={theme} />
              <div className="custom-actions">
                <a href="#/tokens">
                  <Expand size={14} />
                  {t("Open token editor")}
                </a>
              </div>
            </Drawer>
          )}
        </div>
      </div>
      {compare ? (
        <>
          <Sync.Provider value={sync}>
            <div ref={previews} className="grid comparison site-panel" id="playground-previews">
              {presets.map((p) => (
                <Frame key={p.name} demo={sample} preset={p} compare theme={theme} />
              ))}
            </div>
          </Sync.Provider>
          <div className="compare-choose">
            {presets.map((p) => (
              <Button variant="secondary" key={p.name} onClick={() => choose(p)}>
                {selected === p && <Check size={14} />}
                {locale === "zh-CN" ? `使用 ${text(p.name)}` : `Use ${p.name}`}
              </Button>
            ))}
          </div>
        </>
      ) : (
        <div ref={previews} className="grid site-panel" id="playground-previews">
          {demos.map((d) => (
            <Frame key={d.id} demo={d} preset={selected ?? presets[0]} compare={false} theme={theme} />
          ))}
        </div>
      )}
    </main>
  )
}
