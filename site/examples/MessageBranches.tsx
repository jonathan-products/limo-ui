import { MessageBranches } from "@limo-ui/react"

const branches = [
  { id: "brief", content: "Schedule an async review before the next milestone." },
  {
    id: "long",
    content:
      "Schedule an async review on Monday. Ask contributors to flag unresolved decisions before the Wednesday handoff.",
  },
]

export default function Example() {
  return <MessageBranches branches={branches} />
}
