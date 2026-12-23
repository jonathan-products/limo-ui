import { ContextBreakdown, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  instructions: "Instructions",
  attachments: "Attachments",
  conversation: "Conversation",
}
const messages = {
  en,
  "zh-CN": {
    instructions: "指令",
    attachments: "附件",
    conversation: "对话",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <ContextBreakdown
      limit={12000}
      sources={[
        { id: "system", label: copy.instructions, tokens: 1200 },
        { id: "files", label: copy.attachments, tokens: 6000 },
        { id: "thread", label: copy.conversation, tokens: 1800 },
      ]}
    />
  )
}
