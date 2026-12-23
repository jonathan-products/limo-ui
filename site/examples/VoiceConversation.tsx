import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, VoiceConversation, type VoiceState } from "@limo-ui/react"

const en = {
  Ready: "Ready",
  Listening: "Listening",
  Speaking: "Speaking",
  Thinking: "Thinking",
  Error: "Error",
  "Play response state": "Play response state",
}
const copy = {
  en,
  "zh-CN": {
    Ready: "就绪",
    Listening: "聆听中",
    Speaking: "说话中",
    Thinking: "思考中",
    Error: "错误",
    "Play response state": "播放回复状态",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [state, setState] = useState<VoiceState>("idle")
  return (
    <div>
      <VoiceConversation
        state={state}
        label={t(
          (
            {
              idle: "Ready",
              listening: "Listening",
              speaking: "Speaking",
              thinking: "Thinking",
              error: "Error",
            } as const
          )[state],
        )}
        level={state === "speaking" ? 0.8 : 0.2}
        onStart={() => setState("listening")}
        onStop={() => setState("idle")}
      />
      {state === "listening" && (
        <Button size="sm" variant="ghost" onClick={() => setState("speaking")}>
          {t("Play response state")}
        </Button>
      )}
    </div>
  )
}
