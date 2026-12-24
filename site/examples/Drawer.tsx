import { useState } from "react"
import { Drawer, Button, Switch, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const messages = {
  en: { title: "Preferences", updates: "Email updates" },
  "zh-CN": { title: "偏好设置", updates: "电子邮件通知" },
} satisfies Record<LimoLocale, { title: string; updates: string }>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [enabled, setEnabled] = useState(true)
  return (
    <Drawer trigger={<Button variant="secondary">{copy.title}</Button>} title={copy.title}>
      <Switch label={copy.updates} checked={enabled} onCheckedChange={setEnabled} />
    </Drawer>
  )
}
