import { useState } from "react"
import { MessageActions, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  text: "The accessibility review identified three keyboard improvements.",
  edit: "Edit requested.",
  retry: "Retry requested.",
}
const messages = {
  en,
  "zh-CN": { text: "无障碍审阅发现了三项键盘操作改进。", edit: "已请求编辑。", retry: "已请求重试。" },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [status, setStatus] = useState<"" | "edit" | "retry">("")
  return (
    <div className="limo-prompt-stack">
      <p>{copy.text}</p>
      <MessageActions
        copyText={copy.text}
        onEdit={() => setStatus("edit")}
        onRetry={() => setStatus("retry")}
      />
      {status && <div role="status">{copy[status]}</div>}
    </div>
  )
}
