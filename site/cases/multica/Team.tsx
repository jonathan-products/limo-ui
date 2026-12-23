import { useState } from "react"
import {
  AgentNetwork,
  ApprovalInbox,
  Button,
  EmptyState,
  SearchField,
  type AgentNetworkAgent,
} from "@limo-ui/react"
import { Face, State, type Workspace } from "./Board"
import { Delivery } from "./Inspector"
import { current, keyOf, team, type Run } from "./dispatch"

export function Agents({ desk, send, inspect }: Workspace) {
  const handoffs = desk.runs.flatMap((run) => {
    const parent = desk.runs.find((r) => r.id === run.parent)
    return parent && parent.agent !== run.agent
      ? [
          {
            id: String(run.id),
            from: parent.agent,
            to: run.agent,
            label: keyOf(run.issue) + " · Run " + parent.id + " → " + run.id,
          },
        ]
      : []
  })
  const agents = team.map(({ name, host, role }): AgentNetworkAgent => {
    const jobs = desk.runs.filter(
      (r) => r.agent === name && current(desk, r.issue) === r && r.state !== "Approved",
    )
    const offline = desk.offline.includes(name)
    const status = offline
      ? "waiting"
      : jobs.some((j) => j.state === "Running")
        ? "running"
        : jobs.length
          ? "waiting"
          : "idle"
    return {
      id: name,
      name,
      status,
      details: (
        <div className="td-detail">
          <div className="td-line">
            <strong className="td-run">
              <Face name={name} />
              {role} · {host} · {offline ? "Offline" : "Online"}
            </strong>
            <Button variant="secondary" onClick={() => send({ type: "power", agent: name })}>
              {offline ? "Connect " : "Disconnect "}
              {host}
            </Button>
          </div>
          {jobs.map((r) => (
            <button className="td-row" type="button" key={r.id} onClick={() => inspect(r.issue)}>
              {keyOf(r.issue)}
              <span>{desk.issues.find((i) => i.id === r.issue)!.title}</span>
              <State run={r} />
            </button>
          ))}
        </div>
      ),
    }
  })
  return <AgentNetwork title="Team handoffs" agents={agents} handoffs={handoffs} />
}

export function Reviews({ desk, send }: Workspace) {
  const requests = desk.runs
    .filter((r) => ["Review", "Approved", "Rejected"].includes(r.state))
    .slice()
    .reverse()
    .map((r) => ({
      id: String(r.id),
      tool: keyOf(r.issue) + " · Plan v" + r.revision,
      requester: r.agent,
      risk: "low" as const,
      summary: desk.issues.find((i) => i.id === r.issue)!.title,
      details: <Delivery run={r} />,
      decision:
        r.state === "Approved"
          ? ("approve" as const)
          : r.state === "Rejected"
            ? ("reject" as const)
            : undefined,
    }))
  return (
    <>
      <p className="td-note">
        Open Review details to compare plans. Reject sends a recovery pass back to the same agent.
      </p>
      <ApprovalInbox
        title="Acceptance plans"
        requests={requests}
        onDecision={({ requestId, decision }) => send({ type: decision, run: Number(requestId) })}
      />
    </>
  )
}

export function Log({ desk, inspect }: Workspace) {
  const [query, setQuery] = useState("")
  const title = (r: Run) => desk.issues.find((i) => i.id === r.issue)!.title
  const matches = desk.runs
    .slice()
    .reverse()
    .filter((r) =>
      [r.agent, r.state, keyOf(r.issue), title(r), "Run " + r.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
  return (
    <div className="td-detail">
      <SearchField
        aria-label="Search runs"
        value={query}
        onValueChange={setQuery}
        placeholder="Find an agent, issue or status"
      />
      {!matches.length && (
        <EmptyState
          title="No matching runs"
          action={<Button onClick={() => setQuery("")}>Show all runs</Button>}
        />
      )}
      {matches.map((r) => (
        <button
          type="button"
          className="td-row"
          key={r.id}
          aria-label={["Run", r.id, r.agent, keyOf(r.issue), title(r), r.state].join(" ")}
          onClick={() => inspect(r.issue, r.id)}
        >
          <span className="td-key">Run {r.id}</span>
          <strong className="td-run">
            <Face name={r.agent} />
            {r.agent}
          </strong>
          <span className="td-key">{keyOf(r.issue)}</span>
          <span>{title(r)}</span>
          <State run={r} />
        </button>
      ))}
    </div>
  )
}
