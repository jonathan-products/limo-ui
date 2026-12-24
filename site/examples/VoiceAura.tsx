import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  Button,
  ChatComposer,
  Segmented,
  VoiceAura,
  type VoiceAuraState,
} from "@limo-ui/react"

const states = [
  { value: "idle", label: "Idle" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
  { value: "speaking", label: "Speaking" },
  { value: "muted", label: "Muted" },
  { value: "error", label: "Error" },
] as const

function sample() {
  return 0.46 + Math.sin(performance.now() / 250) * 0.34
}

const en = {
  Idle: "Idle",
  Listening: "Listening",
  Thinking: "Thinking",
  Speaking: "Speaking",
  Muted: "Muted",
  Error: "Error",
  "Voice composer message": "Voice composer message",
  "Type or simulate a voice message…": "Type or simulate a voice message…",
  "Voice state": "Voice state",
  "Sample level": "Sample level",
  "Simulate voice level": "Simulate voice level",
  "Show aura": "Show aura",
}
const copy = {
  en,
  "zh-CN": {
    Idle: "空闲",
    Listening: "聆听中",
    Thinking: "思考中",
    Speaking: "说话中",
    Muted: "静音",
    Error: "错误",
    "Voice composer message": "语音输入消息",
    "Type or simulate a voice message…": "输入或模拟一条语音消息…",
    "Voice state": "语音状态",
    "Sample level": "示例音量",
    "Simulate voice level": "模拟语音音量",
    "Show aura": "显示光晕",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [state, setState] = useState<VoiceAuraState>("listening")
  const [active, setActive] = useState(true)
  const [liveSample, setLiveSample] = useState(false)
  const [level, setLevel] = useState(0.45)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-5)", inlineSize: "min(100%, 32rem)" }}>
      <VoiceAura state={state} active={active} level={liveSample ? sample : level}>
        <ChatComposer
          label={t("Voice composer message")}
          onSend={() => setState("thinking")}
          placeholder={t("Type or simulate a voice message…")}
        />
      </VoiceAura>
      <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
        <Segmented
          aria-label={t("Voice state")}
          options={states.map((option) => ({ ...option, label: t(option.label) }))}
          value={state}
          onValueChange={(next) => {
            const supported = states.find(({ value }) => value === next)
            if (supported) setState(supported.value)
          }}
        />
        <label>
          {t("Sample level")}{" "}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={level}
            disabled={liveSample}
            onChange={(event) => setLevel(event.currentTarget.valueAsNumber)}
          />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={liveSample}
            onClick={() => setLiveSample(!liveSample)}
          >
            {t("Simulate voice level")}
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={active} onClick={() => setActive(!active)}>
            {t("Show aura")}
          </Button>
        </div>
      </div>
      <output>{t(states.find(({ value }) => value === state)!.label)}</output>
    </div>
  )
}
