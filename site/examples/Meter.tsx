import { useLimoLocale, type LimoLocale, Meter } from "@limo-ui/react"

const en = {
  label: "Storage used · 64 GB / 100 GB",
}
const copy = {
  en,
  "zh-CN": {
    label: "已使用存储空间 · 64 GB / 100 GB",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return <Meter label={m.label} value={64} max={100} high={85} />
}
