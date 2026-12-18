import { useState } from "react"
import { Button, CollaborationStream, type CollaborationEvent } from "@limo-ui/react"

const initial: CollaborationEvent[] = [
  {
    id: "handoff",
    author: "Mila",
    recipient: "Researcher",
    kind: "Handoff",
    content: "Check source dates for the final brief.",
    time: "10:12",
    dateTime: "10:12",
  },
  {
    id: "review",
    author: "Researcher",
    kind: "Evidence",
    content: "Added two verified references.",
    time: "10:14",
    dateTime: "10:14",
  },
]

export default function Example() {
  const [events, setEvents] = useState(initial)
  return (
    <div className="limo-prompt-stack">
      <CollaborationStream events={events} />
      <Button
        size="sm"
        variant="secondary"
        disabled={events.length > 2}
        onClick={() =>
          setEvents([
            ...events,
            {
              id: "approved",
              author: "Mila",
              kind: "Review",
              content: "Approved the updated citation list.",
              time: "10:16",
              dateTime: "10:16",
            },
          ])
        }
      >
        Add review update
      </Button>
    </div>
  )
}
