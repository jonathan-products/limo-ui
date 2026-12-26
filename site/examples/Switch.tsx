import { Card, Separator, Stack, Switch, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  push: "Push notifications",
  pushHint: "Receive an alert when someone mentions you.",
  digest: "Weekly summary",
  digestHint: "Get one email every Monday.",
}
const copy = {
  en,
  "zh-CN": {
    push: "推送通知",
    pushHint: "有人提到你时立即提醒。",
    digest: "每周摘要",
    digestHint: "每周一通过邮件汇总。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  return (
    <Card>
      <Stack gap={4}>
        <Switch label={t.push} labelPosition="start" description={t.pushHint} defaultChecked />
        <Separator />
        <Switch label={t.digest} labelPosition="start" description={t.digestHint} />
      </Stack>
    </Card>
  )
}
