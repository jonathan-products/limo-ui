import { useState } from "react"
import { ConversationHistory } from "@limo-ui/react"

const items = [
  { id: "design", title: "Design review notes", detail: "Today" },
  { id: "test", title: "Prototype scenarios", detail: "Yesterday" },
  { id: "report", title: "Monthly report outline", detail: "Last week" },
]

export default function Example() {
  const [current, setCurrent] = useState("design")
  return <ConversationHistory items={items} currentId={current} onSelect={setCurrent} />
}
