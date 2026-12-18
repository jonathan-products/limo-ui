import { GanttTimeline } from "@limo-ui/react"

const tasks = [
  {
    id: "research",
    title: "Research",
    start: "2026-12-08",
    end: "2026-12-11",
    description: "Gather requirements and review references.",
  },
  {
    id: "design",
    title: "Design",
    start: "2026-12-12",
    end: "2026-12-16",
    description: "Prepare the first draft.",
  },
  {
    id: "review",
    title: "Review",
    start: "2026-12-15",
    end: "2026-12-18",
    description: "Collect feedback and resolve open comments.",
  },
]

export default function Example() {
  return <GanttTimeline tasks={tasks} />
}
