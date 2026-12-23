import { useLimoLocale, type LimoLocale, ModelPicker } from "@limo-ui/react"

const en = {
  local: "Local",
  offline: "Offline",
}
const copy = {
  en,
  "zh-CN": {
    local: "本地",
    offline: "离线",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const models = [
    { id: "swift", label: "Swift", provider: "Limo" },
    { id: "deep", label: "Deep", provider: "Limo" },
    { id: "offline", label: m.offline, provider: m.local, disabled: true },
  ]
  return <ModelPicker models={models} defaultValue="swift" />
}
