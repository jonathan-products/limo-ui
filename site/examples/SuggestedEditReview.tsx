import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SuggestedEditReview } from "@limo-ui/react"

const en = {
  title: "Clarify the motion summary",
  before: "The control moves quickly.",
  after: "The control returns to rest in 220 ms.",
  label: "Release notes review",
}
const copy = {
  en,
  "zh-CN": {
    title: "明确动效摘要",
    before: "控件快速移动。",
    after: "控件在 220 毫秒内恢复静止。",
    label: "发布说明评审",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const edits = [
  {
    id: "summary",
    title: "Clarify the motion summary",
    before: "The control moves quickly.",
    after: "The control returns to rest in 220 ms.",
  },
]

export default function SuggestedEditReviewExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  return (
    <SuggestedEditReview
      label={text.label}
      edits={edits.map((edit) => ({ ...edit, title: text.title, before: text.before, after: text.after }))}
    />
  )
}
