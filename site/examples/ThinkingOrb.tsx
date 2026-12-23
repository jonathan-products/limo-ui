import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, ThinkingOrb, type ThinkingOrbState } from "@limo-ui/react"

const phases = {
  idle: "Ready",
  thinking: "Thinking",
  searching: "Searching references",
  working: "Running tools",
  composing: "Writing response",
} satisfies Record<ThinkingOrbState, string>

const en = {
  Ready: "Ready",
  Thinking: "Thinking",
  "Searching references": "Searching references",
  "Running tools": "Running tools",
  "Writing response": "Writing response",
  "Agent phase": "Agent phase",
  "Resume motion": "Resume motion",
  "Pause motion": "Pause motion",
}
const copy = {
  en,
  "zh-CN": {
    Ready: "就绪",
    Thinking: "思考中",
    "Searching references": "检索参考资料",
    "Running tools": "运行工具",
    "Writing response": "撰写回复",
    "Agent phase": "智能体阶段",
    "Resume motion": "恢复动画",
    "Pause motion": "暂停动画",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [state, setState] = useState<ThinkingOrbState>("thinking")
  const [paused, setPaused] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", justifyItems: "start" }}>
      <ThinkingOrb state={state} size={64} paused={paused} decorative />
      <div role="status" style={{ display: "flex", alignItems: "center", gap: "var(--limo-space-2)" }}>
        <ThinkingOrb state={state} size={20} paused={paused} decorative />
        {t(phases[state] as keyof typeof en)}
      </div>
      <div
        role="group"
        aria-label={t("Agent phase")}
        style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}
      >
        {(Object.keys(phases) as ThinkingOrbState[]).map((phase) => (
          <Button
            key={phase}
            variant="secondary"
            size="sm"
            aria-pressed={phase === state}
            onClick={() => setState(phase)}
          >
            {t(phases[phase] as keyof typeof en)}
          </Button>
        ))}
        <Button variant="secondary" size="sm" onClick={() => setPaused(!paused)}>
          {paused ? t("Resume motion") : t("Pause motion")}
        </Button>
      </div>
    </div>
  )
}
