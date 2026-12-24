import { useLimoLocale, type LimoLocale, WaveformPlayer } from "@limo-ui/react"

const samples = [
  0.52, 0.35, 0.21, 0.13, 0.56, 0.46, 0.28, 0.17, 0.47, 0.56, 0.34, 0.21, 0.12, 0.57, 0.43, 0.25, 0.15,
  0.56, 0.51, 0.31, 0.19, 0.11, 0.57, 0.37, 0.22, 0.14, 0.56, 0.47, 0.26, 0.17, 0.48, 0.56, 0.33, 0.2, 0.12,
  0.57, 0.42, 0.26, 0.15, 0.56, 0.51, 0.3, 0.18, 0.11, 0.56, 0.38, 0.23, 0.14, 0.56, 0.47, 0.28, 0.17, 0.1,
  0.06, 0.04, 0.02, 0.01, 0.01, 0.0, 0.0,
]

const en = {
  "Morning chime": "Morning chime",
}
const copy = {
  en,
  "zh-CN": {
    "Morning chime": "晨间铃声",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return <WaveformPlayer label={t("Morning chime")} src="./media/roadmap-chime.mp3" samples={samples} />
}
