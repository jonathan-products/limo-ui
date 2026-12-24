import { useLimoLocale, type LimoLocale, ToggleGroup } from "@limo-ui/react"

const options = [
  { value: "bold", label: "Bold" },
  { value: "italic", label: "Italic" },
  { value: "underline", label: "Underline" },
]

const en = {
  Bold: "Bold",
  Italic: "Italic",
  Underline: "Underline",
  "Text styles": "Text styles",
}
const copy = {
  en,
  "zh-CN": {
    Bold: "加粗",
    Italic: "斜体",
    Underline: "下划线",
    "Text styles": "文本样式",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <ToggleGroup
      aria-label={t("Text styles")}
      options={options.map((option) => ({ ...option, label: t(option.label as keyof typeof en) }))}
      defaultValue={["bold"]}
      multiple
    />
  )
}
