import { useLimoLocale, type LimoLocale, Toggle } from "@limo-ui/react"

const en = {
  Bold: "Bold",
  Italic: "Italic",
  Underline: "Underline",
}
const copy = {
  en,
  "zh-CN": {
    Bold: "加粗",
    Italic: "斜体",
    Underline: "下划线",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Toggle aria-label={t("Bold")}>
        <b>B</b>
      </Toggle>
      <Toggle aria-label={t("Italic")}>
        <i>I</i>
      </Toggle>
      <Toggle aria-label={t("Underline")}>
        <u>U</u>
      </Toggle>
    </div>
  )
}
