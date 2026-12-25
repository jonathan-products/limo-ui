import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AITask, BorderBeam, Button, ChatComposer, type BorderBeamVariant } from "@limo-ui/react"

const variants = ["rotate", "line", "pulse", "pulse-inner", "pulse-outside"] as const

const en = {
  simulate: "Simulate activity",
  prompt: "Ask about the project…",
  title: "Summarize project notes",
  sources: "Read source notes",
  outline: "Draft outline",
  stop: "Stop draft",
  run: "Run draft",
  working: "Working",
  ended: "Activity ended",
  ready: "Ready",
  variant: "Halo variant",
  intensity: "Intensity",
  inner: "Inner halo",
  outer: "Outer halo",
}
const messages = {
  en,
  "zh-CN": {
    simulate: "模拟活动",
    prompt: "询问项目相关问题…",
    title: "总结项目笔记",
    sources: "阅读原始笔记",
    outline: "拟定提纲",
    stop: "停止草稿",
    run: "生成草稿",
    working: "运行中",
    ended: "活动已结束",
    ready: "就绪",
    variant: "光晕变体",
    intensity: "强度",
    inner: "内向光晕",
    outer: "外扩光晕",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [active, setActive] = useState(false)
  const [faded, setFaded] = useState(false)
  const [variant, setVariant] = useState<BorderBeamVariant>("rotate")
  const [intensity, setIntensity] = useState(0.85)
  function change(next: boolean) {
    setFaded(false)
    setActive(next)
  }

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", inlineSize: "min(100%, 32rem)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button variant="secondary" size="sm" aria-pressed={active} onClick={() => change(!active)}>
          {copy.simulate}
        </Button>
      </div>
      <BorderBeam
        active={active}
        variant={variant}
        intensity={intensity}
        onFadeOutEnd={() => setFaded(true)}
      >
        <ChatComposer
          loading={active}
          onSend={() => change(true)}
          onStop={() => change(false)}
          placeholder={copy.prompt}
        />
      </BorderBeam>
      <fieldset style={{ display: "grid", gap: "var(--limo-space-2)", margin: 0, padding: 0, border: 0 }}>
        <legend>{copy.variant}</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
          {variants.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={variant === item ? "secondary" : "ghost"}
              aria-pressed={variant === item}
              onClick={() => setVariant(item)}
            >
              {item}
            </Button>
          ))}
        </div>
        <label style={{ display: "grid", gap: "var(--limo-space-1)" }}>
          {copy.intensity}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={intensity}
            aria-valuetext={intensity.toFixed(2)}
            onChange={(event) => setIntensity(event.currentTarget.valueAsNumber)}
          />
        </label>
      </fieldset>
      <BorderBeam active={active} variant="pulse" intensity={intensity}>
        <AITask
          title={copy.title}
          steps={[
            { id: "sources", label: copy.sources, status: "complete" },
            { id: "outline", label: copy.outline, status: active ? "running" : "pending" },
          ]}
        />
      </BorderBeam>
      <BorderBeam active={active} variant="line" palette="accent" intensity={intensity}>
        <Button size="sm" variant="secondary" onClick={() => change(!active)}>
          {active ? copy.stop : copy.run}
        </Button>
      </BorderBeam>
      <BorderBeam active={active} variant="pulse-inner" palette="accent" intensity={intensity}>
        <div className="limo-task" style={{ padding: "var(--limo-space-4)" }} aria-label={copy.inner}>
          {copy.inner}
        </div>
      </BorderBeam>
      <BorderBeam active={active} variant="pulse-outside" palette="accent" intensity={intensity}>
        <div className="limo-task" style={{ padding: "var(--limo-space-4)" }} aria-label={copy.outer}>
          {copy.outer}
        </div>
      </BorderBeam>
      <output>{active ? copy.working : faded ? copy.ended : copy.ready}</output>
    </div>
  )
}
