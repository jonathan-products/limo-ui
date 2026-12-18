import { ContextBreakdown } from "@limo-ui/react"

export default function Example() {
  return (
    <ContextBreakdown
      limit={12000}
      sources={[
        { id: "system", label: "Instructions", tokens: 1200 },
        { id: "files", label: "Attachments", tokens: 6000 },
        { id: "thread", label: "Conversation", tokens: 1800 },
      ]}
    />
  )
}
