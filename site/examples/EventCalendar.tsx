import { EventCalendar } from "@limo-ui/react"

const events = [
  { id: "review", title: "Review the brief", date: new Date(2026, 11, 16), details: "09:30 · Studio" },
  { id: "demo", title: "Design demo", date: new Date(2026, 11, 16), details: "13:00 · Review room" },
  { id: "handoff", title: "Project handoff", date: new Date(2026, 11, 19), details: "11:30 · Studio" },
]

export default function Example() {
  return <EventCalendar defaultValue={events[0].date} events={events} />
}
