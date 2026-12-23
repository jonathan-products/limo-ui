import { useState } from "react"
import {
  Button,
  CollaborationStream,
  useLimoLocale,
  type LimoLocale,
  type CollaborationEvent,
} from "@limo-ui/react"
const en = {
  researcher: "Researcher",
  handoff: "Handoff",
  evidence: "Evidence",
  review: "Review",
  check: "Check source dates for the final brief.",
  added: "Added two verified references.",
  approved: "Approved the updated citation list.",
  add: "Add review update",
}
const messages = {
  en,
  "zh-CN": {
    researcher: "研究员",
    handoff: "交接",
    evidence: "证据",
    review: "审阅",
    check: "核对最终简报中的来源日期。",
    added: "已添加两项经核实的参考资料。",
    approved: "已批准更新后的引用清单。",
    add: "添加审阅动态",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [added, setAdded] = useState(false)
  const events: CollaborationEvent[] = [
    {
      id: "handoff",
      author: "Mila",
      recipient: copy.researcher,
      kind: copy.handoff,
      content: copy.check,
      time: "10:12",
      dateTime: "10:12",
    },
    {
      id: "review",
      author: copy.researcher,
      kind: copy.evidence,
      content: copy.added,
      time: "10:14",
      dateTime: "10:14",
    },
    ...(added
      ? [
          {
            id: "approved",
            author: "Mila",
            kind: copy.review,
            content: copy.approved,
            time: "10:16",
            dateTime: "10:16",
          },
        ]
      : []),
  ]
  return (
    <div className="limo-prompt-stack">
      <CollaborationStream events={events} />
      <Button size="sm" variant="secondary" disabled={added} onClick={() => setAdded(true)}>
        {copy.add}
      </Button>
    </div>
  )
}
