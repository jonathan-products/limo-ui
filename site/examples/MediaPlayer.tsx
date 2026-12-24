import { useLimoLocale, type LimoLocale, MediaPlayer } from "@limo-ui/react"

const en = {
  label: "Morning chime",
}
const copy = {
  en,
  "zh-CN": {
    label: "晨间铃声",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return <MediaPlayer kind="audio" src="./media/roadmap-chime.mp3" label={m.label} />
}
