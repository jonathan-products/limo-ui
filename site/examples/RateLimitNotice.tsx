import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { RateLimitNotice } from "@limo-ui/react"

const en = {
  "Rate limit reached": "Rate limit reached",
  "Request sent.": "Request sent.",
}
const copy = {
  en,
  "zh-CN": {
    "Rate limit reached": "已达到速率限制",
    "Request sent.": "请求已发送。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [limited, setLimited] = useState(true)
  const [resetAt] = useState(() => new Date(Date.now() + 5000))
  return limited ? (
    <RateLimitNotice title={t("Rate limit reached")} resetAt={resetAt} onRetry={() => setLimited(false)} />
  ) : (
    <p role="status">{t("Request sent.")}</p>
  )
}
