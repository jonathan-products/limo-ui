import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"
import {
  Badge,
  Button,
  Card,
  MetalRing,
  Segmented,
  useLimoLocale,
  type LimoLocale,
  type MetalRingFinish,
  type MetalRingShape,
} from "@limo-ui/react"

const finishes = [
  { value: "silver", label: "Silver" },
  { value: "gold", label: "Gold" },
  { value: "chromatic", label: "Chromatic" },
] as const

const shapes = [
  { value: "circle", label: "Circle" },
  { value: "pill", label: "Pill" },
  { value: "rounded", label: "Rounded" },
] as const

const en = {
  Silver: "Silver",
  Gold: "Gold",
  Chromatic: "Chromatic",
  Circle: "Circle",
  Pill: "Pill",
  Rounded: "Rounded",
  Finish: "Finish",
  Shape: "Shape",
  Send: "Send message",
  PreviewSend: "Preview send",
  PreviewContinue: "Preview continue",
  Continue: "Continue with Pro",
  Live: "Live",
  Ready: "Assistant ready",
  Badge: "Pro",
  Status: "The metal ring stays decorative while the send control keeps its name.",
  Pause: "Pause sheen",
  Resume: "Resume sheen",
  Hide: "Hide ring",
  Show: "Show ring",
  GlowOn: "Hide glow",
  GlowOff: "Show glow",
  Strength: "Strength",
  Speed: "Speed",
  Paused: "Paused",
  Flowing: "Flowing",
  Hidden: "Hidden",
}
const copy = {
  en,
  "zh-CN": {
    Silver: "银色",
    Gold: "金色",
    Chromatic: "幻彩",
    Circle: "圆形",
    Pill: "胶囊",
    Rounded: "圆角",
    Finish: "金属质感",
    Shape: "外形",
    Send: "发送消息",
    PreviewSend: "预览发送",
    PreviewContinue: "预览继续",
    Continue: "继续使用专业版",
    Live: "进行中",
    Ready: "助手已就绪",
    Badge: "专业版",
    Status: "金属环仅作装饰，发送控件仍保留原有名称。",
    Pause: "暂停光泽",
    Resume: "继续光泽",
    Hide: "隐藏圆环",
    Show: "显示圆环",
    GlowOn: "隐藏光晕",
    GlowOff: "显示光晕",
    Strength: "强度",
    Speed: "速度",
    Paused: "已暂停",
    Flowing: "流动中",
    Hidden: "已隐藏",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [finish, setFinish] = useState<MetalRingFinish>("silver")
  const [shape, setShape] = useState<MetalRingShape>("rounded")
  const [paused, setPaused] = useState(false)
  const [active, setActive] = useState(true)
  const [glow, setGlow] = useState(true)
  const [strength, setStrength] = useState(0.96)
  const [speed, setSpeed] = useState(1)
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])
  const ring = { finish, active, paused, glow, strength, speed }
  const still = paused || speed === 0 || reduceMotion

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-5)", inlineSize: "min(100%, 32rem)" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "var(--limo-space-4)",
        }}
      >
        <MetalRing {...ring} shape="circle">
          <Button iconOnly aria-label={t("Send")} style={{ borderRadius: "50%" }}>
            <ArrowUp size={16} aria-hidden="true" />
          </Button>
        </MetalRing>
        <MetalRing {...ring} shape="pill">
          <Button style={{ borderRadius: "var(--limo-radius-full)" }}>{t("Continue")}</Button>
        </MetalRing>
        <MetalRing {...ring} shape="pill">
          <Badge tone="accent">{t("Badge")}</Badge>
        </MetalRing>
      </div>
      <MetalRing {...ring} shape="rounded">
        <Card>
          <Badge tone="success">{t("Live")}</Badge>
          <h2 style={{ margin: "var(--limo-space-2) 0 0", fontSize: "1rem" }}>{t("Ready")}</h2>
          <p style={{ margin: "var(--limo-space-2) 0 0", color: "var(--limo-muted)" }}>{t("Status")}</p>
        </Card>
      </MetalRing>
      <MetalRing
        {...ring}
        shape={shape}
        radius={shape === "rounded" ? undefined : shape === "pill" ? "var(--limo-radius-full)" : "50%"}
      >
        {shape === "circle" ? (
          <Button iconOnly aria-label={t("PreviewSend")} style={{ borderRadius: "50%" }}>
            <ArrowUp size={16} aria-hidden="true" />
          </Button>
        ) : shape === "pill" ? (
          <Button style={{ borderRadius: "var(--limo-radius-full)" }}>{t("PreviewContinue")}</Button>
        ) : (
          <Badge tone="accent" style={{ borderRadius: "var(--limo-radius-lg)", padding: "0.55rem 0.9rem" }}>
            {t("Ready")}
          </Badge>
        )}
      </MetalRing>
      <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
        <div style={{ inlineSize: "max-content", maxInlineSize: "100%" }}>
          <Segmented
            aria-label={t("Finish")}
            options={finishes.map((option) => ({ ...option, label: t(option.label) }))}
            value={finish}
            onValueChange={(next) => {
              const supported = finishes.find(({ value }) => value === next)
              if (supported) setFinish(supported.value)
            }}
          />
        </div>
        <div style={{ inlineSize: "max-content", maxInlineSize: "100%", minInlineSize: "min(100%, 22rem)" }}>
          <Segmented
            aria-label={t("Shape")}
            style={{ inlineSize: "100%" }}
            options={shapes.map((option) => ({ ...option, label: t(option.label) }))}
            value={shape}
            onValueChange={(next) => {
              const supported = shapes.find(({ value }) => value === next)
              if (supported) setShape(supported.value)
            }}
          />
        </div>
        <label>
          {t("Strength")}{" "}
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.02}
            value={strength}
            onChange={(event) => setStrength(event.currentTarget.valueAsNumber)}
          />
        </label>
        <label>
          {t("Speed")}{" "}
          <input
            type="range"
            min={0}
            max={2.4}
            step={0.1}
            value={speed}
            onChange={(event) => setSpeed(event.currentTarget.valueAsNumber)}
          />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
            style={{ minInlineSize: "7.5rem" }}
          >
            {paused ? t("Resume") : t("Pause")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={!active}
            onClick={() => setActive(!active)}
            style={{ minInlineSize: "7.5rem" }}
          >
            {active ? t("Hide") : t("Show")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={!glow}
            onClick={() => setGlow(!glow)}
            style={{ minInlineSize: "7.5rem" }}
          >
            {glow ? t("GlowOn") : t("GlowOff")}
          </Button>
        </div>
      </div>
      <output>
        {t(finishes.find(({ value }) => value === finish)!.label)} ·{" "}
        {t(shapes.find(({ value }) => value === shape)!.label)} ·{" "}
        {!active ? t("Hidden") : still ? t("Paused") : t("Flowing")}
      </output>
    </div>
  )
}
