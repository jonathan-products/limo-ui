import { type CSSProperties, type Dispatch } from "react"
import { Button, EmptyState, KanbanBoard } from "@limo-ui/react"
import {
  ArrowRightLeft,
  CheckCheck,
  CircleAlert,
  CircleDashed,
  Clock3,
  Inbox,
  Pause,
  Play,
  ScanEye,
} from "lucide-react"
import {
  current,
  keyOf,
  lanes,
  owner,
  profile,
  stages,
  team,
  type Action,
  type Desk,
  type Issue,
  type Run,
} from "./dispatch"

// Original 12-unit sprites. The same marks identify an executor in every view.
const faces = [
  "M2 2h8v2h1v6H1V4h1zm1 1v2H2v1h3v1h2V6h3V5H9V3z",
  "M2 1h2v2h4V1h2v3h1v6H9v1H3v-1H1V4h1z",
  "M4 1h4v1h2v2h1v5H9v2H7V9H5v2H3V9H1V4h1V2h2z",
  "M5 1h2v2h3v2h2v4h-2v2H2V9H0V5h2V3h3z",
]
const colors = ["#6f7884", "#9760e9", "#e56333", "#169779"]
function sprite(index: number) {
  const eyes = index ? '<path fill="white" d="M3 5h2v2H3zm4 0h2v2H7z"/>' : ""
  return (
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><path fill-rule="evenodd" fill="' +
        colors[index] +
        '" d="' +
        faces[index] +
        '"/>' +
        eyes +
        "</svg>",
    ) +
    '")'
  )
}
const icons = faces.map((_, index) => sprite(index))
export function Face({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="td-face" style={{ backgroundImage: icons[lanes.indexOf(name)] }} />
  )
}
export const options = (values: string[]) => values.map((value) => ({ value, label: value }))
export const agentOptions = team.map((a) => ({ value: a.name, label: a.name + " · " + a.host }))
export function State({ run }: { run?: Run }) {
  const status = run?.state ?? "Ready"
  const Icon =
    status === "Running"
      ? Play
      : status === "Review"
        ? ScanEye
        : status === "Failed"
          ? CircleAlert
          : status === "Paused"
            ? Pause
            : status === "Queued"
              ? Clock3
              : status === "Ready"
                ? CircleDashed
                : CheckCheck
  return (
    <span className="td-state" data-status={status}>
      <Icon size={13} />
      {status}
    </span>
  )
}
export interface Workspace {
  desk: Desk
  send: Dispatch<Action>
  inspect: (issue: number, run?: number) => void
}
function CardBody({ desk, issue, inspect }: Pick<Workspace, "desk" | "inspect"> & { issue: Issue }) {
  const run = current(desk, issue.id)
  const parent = desk.runs.find((r) => r.id === run?.parent)
  const waiting = run?.state === "Queued"
  const hint = !run
    ? "Choose an agent"
    : run.state === "Failed"
      ? "Missing report fixture"
      : run.state === "Review"
        ? "Acceptance plan · v" + run.revision
        : waiting
          ? desk.offline.includes(run.agent)
            ? profile(run.agent).host + " offline"
            : "Waiting for a slot"
          : stages[Math.floor(run.ticks / 10)]
  return (
    <button type="button" className="td-ticket" data-ticket={issue.id} onClick={() => inspect(issue.id)}>
      <span className="td-line">
        <span className="td-key">{keyOf(issue.id)}</span>
        <State run={run} />
      </span>
      <strong>{issue.title}</strong>
      <span className="td-hint">
        {parent && parent.agent !== run?.agent && (
          <span title={"From " + parent.agent}>
            <Face name={parent.agent} />
            <ArrowRightLeft size={12} />
          </span>
        )}
        {hint}
      </span>
      {run && (run.state === "Running" || run.state === "Paused") && (
        <span aria-hidden className="td-meter">
          <span style={{ transform: "scaleX(" + run.ticks / 30 + ")" }} />
        </span>
      )}
      <span className="td-project" data-project={issue.project}>
        {issue.project}
      </span>
    </button>
  )
}

export function Board({
  desk,
  send,
  inspect,
  issues,
  clear,
}: Workspace & { issues: Issue[]; clear: () => void }) {
  if (!issues.length)
    return (
      <EmptyState
        icon={<Inbox />}
        title="No matching issues"
        action={<Button onClick={clear}>Clear filters</Button>}
      />
    )
  const columns = lanes.map((id, i) => ({
    id,
    title:
      id +
      (i ? " · " + profile(id).role : "") +
      "  (" +
      issues.filter((issue) => owner(desk, issue.id) === id).length +
      ")",
  }))
  const cards = issues.map((issue) => ({
    id: String(issue.id),
    title: keyOf(issue.id),
    columnId: owner(desk, issue.id),
    description: <CardBody desk={desk} issue={issue} inspect={inspect} />,
  }))
  return (
    <div
      className="td-board"
      style={Object.fromEntries(icons.map((icon, i) => ["--td-icon-" + i, icon])) as CSSProperties}
    >
      <KanbanBoard
        columns={columns}
        cards={cards}
        emptyLabel="No open issues"
        moveLabel={(card) => "Assign " + card.title}
        onMove={(id, to) => send({ type: "move", id: Number(id), to })}
      />
    </div>
  )
}
