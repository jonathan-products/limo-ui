import { RunTrace, type TraceSpan } from "@limo-ui/react"

const spans: readonly TraceSpan[] = [
  {
    id: "review",
    name: "Review release",
    startMs: 0,
    durationMs: 6280,
    status: "complete",
    details: "Collected readiness checks for Harbour’s next release.",
  },
  {
    id: "notes",
    parentId: "review",
    name: "Load release notes",
    startMs: 410,
    durationMs: 970,
    status: "complete",
    details: "Loaded four changes from the prepared release notes.",
  },
  {
    id: "checks",
    parentId: "review",
    name: "Verify assets",
    startMs: 1680,
    durationMs: 2900,
    status: "error",
    details: "The approval image needs an updated caption.",
  },
  {
    id: "found",
    parentId: "checks",
    name: "Flag missing caption",
    startMs: 2910,
    durationMs: 0,
    status: "complete",
    details: "The trace recorded the missing caption as an instant event.",
  },
  {
    id: "handoff",
    name: "Request an editor",
    startMs: 6280,
    durationMs: 2200,
    status: "running",
    details: "Waiting for an editor to pick up the issue.",
  },
]

export default function Example() {
  return <RunTrace title="Release readiness" spans={spans} />
}
