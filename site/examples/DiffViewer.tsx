import { DiffViewer, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const before = "palette: neutral\nspacing: 10\nradius: 8"
const after = "palette: neutral\nspacing: 12\nradius: 8\ntheme: soft"

const messages = {
  en: { label: "Theme configuration changes" },
  "zh-CN": { label: "主题配置更改" },
} satisfies Record<LimoLocale, { label: string }>

export default function DiffViewerExample() {
  const { locale } = useLimoLocale()
  return <DiffViewer label={messages[locale].label} before={before} after={after} />
}
