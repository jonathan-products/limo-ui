import { ActivityTimeline } from "@limo-ui/react"

const items = [
  {
    id: "upload",
    title: "Mira uploaded a workbook",
    timeLabel: "Dec 16, 09:45",
    dateTime: "2026-12-16T09:45:00+08:00",
  },
  {
    id: "review",
    title: "Avery requested a review",
    timeLabel: "Dec 16, 10:20",
    dateTime: "2026-12-16T10:20:00+08:00",
    details: "Design brief",
  },
  {
    id: "publish",
    title: "Sam published the notes",
    timeLabel: "Dec 16, 14:10",
    dateTime: "2026-12-16T14:10:00+08:00",
  },
]

export default function Example() {
  return <ActivityTimeline items={items} />
}
