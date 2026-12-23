import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RichTextEditor } from "@limo-ui/react"

const en = {
  "Project notes": "Project notes",
  "Review notes": "Review notes",
  "\nSelect a phrase to apply formatting.": "\nSelect a phrase to apply formatting.",
}
const copy = {
  en,
  "zh-CN": {
    "Project notes": "项目笔记",
    "Review notes": "评审笔记",
    "\nSelect a phrase to apply formatting.": "\n选中一段文字以应用格式。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <RichTextEditor
      label={t("Project notes")}
      defaultValue={[
        { text: t("Review notes"), marks: ["bold"] },
        { text: t("\nSelect a phrase to apply formatting.") },
      ]}
    />
  )
}
