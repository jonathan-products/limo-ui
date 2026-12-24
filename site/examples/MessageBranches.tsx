import { MessageBranches, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  brief: "Schedule an async review before the next milestone.",
  long: "Schedule an async review on Monday. Ask contributors to flag unresolved decisions before the Wednesday handoff.",
}
const messages = {
  en,
  "zh-CN": {
    brief: "在下一个里程碑之前安排异步审阅。",
    long: "周一安排异步审阅。请参与者在周三交接前标记尚未解决的决策。",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <MessageBranches
      branches={[
        { id: "brief", content: copy.brief },
        { id: "long", content: copy.long },
      ]}
    />
  )
}
