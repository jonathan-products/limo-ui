import { useState } from "react"
import { Bold, Italic, Underline } from "lucide-react"
import { Card, Stack, Toggle, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  title: "Formatting",
  sample: "Notes from the field",
}
const copy = {
  en,
  "zh-CN": { bold: "加粗", italic: "斜体", underline: "下划线", title: "格式", sample: "实地考察笔记" },
} satisfies Record<LimoLocale, typeof en>
const marks = [
  ["bold", Bold],
  ["italic", Italic],
  ["underline", Underline],
] as const

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [format, setFormat] = useState({ bold: false, italic: false, underline: false })
  return (
    <Card>
      <Stack gap={4} align="center">
        <Stack direction="row" gap={1} role="group" aria-label={t.title} wrap>
          {marks.map(([key, Icon]) => (
            <Toggle
              key={key}
              aria-label={t[key]}
              pressed={format[key]}
              onPressedChange={(pressed) => setFormat((current) => ({ ...current, [key]: pressed }))}
            >
              <Icon size={16} aria-hidden />
            </Toggle>
          ))}
        </Stack>
        <span
          style={{
            fontSize: "1.125rem",
            fontWeight: format.bold ? 700 : 400,
            fontStyle: format.italic ? "italic" : "normal",
            fontSynthesis: "style",
            textDecoration: format.underline ? "underline" : "none",
            textUnderlineOffset: "0.2em",
            textAlign: "center",
          }}
        >
          {t.sample}
        </span>
      </Stack>
    </Card>
  )
}
