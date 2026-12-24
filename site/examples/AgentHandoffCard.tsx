import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  AgentHandoffCard,
  Button,
  Stack,
  type HandoffStatus,
} from "@limo-ui/react"

const en = {
  from: "Researcher",
  to: "Editor",
  title: "Check the source notes",
  details: "Review the two citations and flag any duplicate sources.",
  reset: "Reset sample",
}
const copy = {
  en,
  "zh-CN": {
    from: "研究员",
    to: "编辑",
    title: "检查来源笔记",
    details: "审查两处引文并标记重复来源。",
    reset: "重置示例",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [status, setStatus] = useState<HandoffStatus>("pending")
  return (
    <Stack align="start" style={{ width: "100%" }}>
      <AgentHandoffCard
        from={messages.from}
        to={messages.to}
        title={messages.title}
        details={messages.details}
        status={status}
        onDecide={(decision) => setStatus(decision === "accept" ? "accepted" : "declined")}
      />
      {status !== "pending" && (
        <Button size="sm" variant="secondary" onClick={() => setStatus("pending")}>
          {messages.reset}
        </Button>
      )}
    </Stack>
  )
}
