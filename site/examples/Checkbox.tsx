import { Card, Checkbox, Stack, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  comments: "Include comments",
  commentsHint: "Keep replies next to each paragraph.",
  history: "Include version history",
  historyHint: "Export earlier drafts with the final copy.",
}
const copy = {
  en,
  "zh-CN": {
    comments: "包含评论",
    commentsHint: "在对应段落旁保留回复。",
    history: "包含版本历史",
    historyHint: "同时导出早期草稿。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  return (
    <Card>
      <Stack gap={4}>
        <Checkbox label={t.comments} description={t.commentsHint} defaultChecked />
        <Checkbox label={t.history} description={t.historyHint} />
      </Stack>
    </Card>
  )
}
