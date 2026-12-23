import { useState } from "react"
import { useLimoLocale, type LimoLocale, VoiceActivityIndicator } from "@limo-ui/react"

const en = {
  Speaking: "Speaking",
  Ready: "Ready",
  "Sample level": "Sample level",
}
const copy = {
  en,
  "zh-CN": {
    Speaking: "说话中",
    Ready: "就绪",
    "Sample level": "示例音量",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [level, setLevel] = useState(0.5)
  return (
    <div>
      <VoiceActivityIndicator
        state={level ? "speaking" : "idle"}
        label={level ? t("Speaking") : t("Ready")}
        level={level}
      />
      <label>
        {t("Sample level")}{" "}
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={level}
          onChange={(event) => setLevel(event.currentTarget.valueAsNumber)}
        />
      </label>
    </div>
  )
}
