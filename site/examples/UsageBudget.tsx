import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, UsageBudget } from "@limo-ui/react"

const en = {
  "Daily requests": "Daily requests",
  "Add 10 requests": "Add 10 requests",
}
const copy = {
  en,
  "zh-CN": {
    "Daily requests": "每日请求",
    "Add 10 requests": "增加 10 次请求",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [used, setUsed] = useState(75)
  return (
    <div>
      <UsageBudget label={t("Daily requests")} used={used} limit={100} />
      <Button size="sm" variant="secondary" onClick={() => setUsed((total) => total + 10)}>
        {t("Add 10 requests")}
      </Button>
    </div>
  )
}
