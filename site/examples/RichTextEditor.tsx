import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { RichTextEditor, type RichTextRun } from "@limo-ui/react"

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
  const [edited, setEdited] = useState<readonly RichTextRun[] | null>(null)
  return (
    <RichTextEditor
      label={t("Project notes")}
      value={
        edited ?? [
          { text: t("Review notes"), marks: ["bold"], href: "https://example.com/reviews" },
          { text: t("\nSelect a phrase to apply formatting.") },
        ]
      }
      onValueChange={setEdited}
    />
  )
}
