import { useState } from "react"
import { useLimoLocale, type LimoLocale, AgentSteering, type SteeringRequest } from "@limo-ui/react"

const en = {
  immediate: "immediate",
  checkpoint: "next checkpoint",
}
const copy = {
  en,
  "zh-CN": {
    immediate: "立即执行",
    checkpoint: "下一检查点",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [steering, setSteering] = useState<SteeringRequest>()
  return (
    <AgentSteering
      onSubmit={setSteering}
      lastDirection={
        steering
          ? `${steering.direction} (${steering.timing === "now" ? m.immediate : m.checkpoint})`
          : undefined
      }
    />
  )
}
