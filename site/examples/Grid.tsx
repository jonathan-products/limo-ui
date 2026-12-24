import { Card, Grid, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  inbox: "Inbox",
  calendar: "Calendar",
  files: "Files",
}
const messages = {
  en,
  "zh-CN": {
    inbox: "收件箱",
    calendar: "日历",
    files: "文件",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Grid minColumnWidth="7rem" gap={2} style={{ width: "100%" }}>
      <Card>{copy.inbox}</Card>
      <Card>{copy.calendar}</Card>
      <Card>{copy.files}</Card>
    </Grid>
  )
}
