import { useLimoLocale, type LimoLocale, KeyboardShortcut } from "@limo-ui/react"

const en = {
  search: "Quick search",
}
const copy = {
  en,
  "zh-CN": {
    search: "快速搜索",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <span>
      {m.search} <KeyboardShortcut keys={["Ctrl", "K"]} />
    </span>
  )
}
