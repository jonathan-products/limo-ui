import { useState } from "react"
import { Button, ErrorState, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { CircleAlert } from "lucide-react"

const en = {
  ready: "Reports are ready.",
  unavailable: "Reports unavailable",
  retry: "Retry",
  timeout: "The last request timed out.",
}
const messages = {
  en,
  "zh-CN": {
    ready: "报告已就绪。",
    unavailable: "报告暂不可用",
    retry: "重试",
    timeout: "上次请求超时。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [ready, setReady] = useState(false)
  return ready ? (
    <p role="status">{copy.ready}</p>
  ) : (
    <ErrorState
      title={copy.unavailable}
      icon={<CircleAlert size={20} />}
      action={
        <Button size="sm" variant="secondary" onClick={() => setReady(true)}>
          {copy.retry}
        </Button>
      }
    >
      {copy.timeout}
    </ErrorState>
  )
}
