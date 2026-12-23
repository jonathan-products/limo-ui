import { AgentNetwork, Button, Dialog, SearchField, Select, Switch } from "@limo-ui/react"
import { useState } from "react"
import {
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CloudOff,
  GitBranch,
  Laptop,
  Plus,
  Server,
  Waves,
} from "lucide-react"
import {
  cpu,
  elapsed,
  host,
  status,
  tickets,
  type State,
  type Action,
  type Task,
  type Launch,
} from "./runtime"

export type Fleet = { state: State; send: (action: Action) => void }
const icons = {
  Running: CircleDashed,
  Paused: CirclePause,
  Complete: CircleCheck,
  Failed: CircleAlert,
  Offline: CloudOff,
}
export function Stage({ task, online }: { task: Task; online: boolean }) {
  const value = status(task, online)
  const Icon = icons[value]
  return (
    <span className="oc-row oc-status" data-state={value}>
      <Icon size={14} />
      {value}
    </span>
  )
}
function NewTask({ state, send }: Fleet) {
  const [open, setOpen] = useState(false)
  const [job, set] = useState<Launch>({ kind: "fare", remote: false, model: "Atlas", fail: false })
  const options = Object.entries(tickets).map(([value, { title }]) => ({ value, label: title }))
  const blocked = job.remote && !state.online
  return (
    <Dialog
      title="New worktree"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" className="oc-new" variant="secondary">
          <Plus size={16} />
          New task
        </Button>
      }
    >
      <div className="oc-launch">
        <strong>Harbor / Ticket</strong>
        <Select
          aria-label="Ticket"
          options={options}
          value={job.kind}
          onValueChange={(kind) => set({ ...job, kind: kind as Launch["kind"] })}
        />
        <p>{tickets[job.kind].prompt}</p>
        <span className="oc-row">
          <GitBranch size={14} />
          fix/{job.kind}-{state.tasks.length + 1}
        </span>
        <strong>Agent model</strong>
        <Select
          aria-label="Agent model"
          options={["Atlas", "Swift"].map((value) => ({ value, label: value }))}
          value={job.model}
          onValueChange={(model) => set({ ...job, model: model as Launch["model"] })}
        />
        <strong>Runtime</strong>
        <Select
          aria-label="Runtime"
          options={[
            { value: "local", label: "Local Mac" },
            { value: "remote", label: "Cloud 01" },
          ]}
          value={job.remote ? "remote" : "local"}
          onValueChange={(value) => set({ ...job, remote: value === "remote" })}
        />
        <Switch
          label="Fail the first check"
          checked={job.fail}
          onCheckedChange={(fail) => set({ ...job, fail })}
        />
        {blocked ? (
          <Button variant="secondary" onClick={() => send({ type: "network" })}>
            Reconnect Cloud 01
          </Button>
        ) : (
          <p>Local simulation · No code leaves this browser.</p>
        )}
        <Button
          disabled={blocked}
          onClick={() => {
            send({ type: "launch", ...job })
            setOpen(false)
          }}
        >
          Launch agent
        </Button>
      </div>
    </Dialog>
  )
}

function Worker({
  task,
  online,
  active,
  select,
}: {
  task: Task
  online: boolean
  active: boolean
  select: () => void
}) {
  return (
    <button className="oc-worker" aria-current={active ? "true" : undefined} onClick={select}>
      <span className="oc-row">
        <strong>{tickets[task.kind].title}</strong>
        <Stage task={task} online={online} />
      </span>
      <span className="oc-row oc-branch">
        <GitBranch size={13} />
        {task.branch}
      </span>
      <span className="oc-row oc-meta">
        <span className="oc-model" data-model={task.model}>
          {task.model[0]}
        </span>
        {task.model}
        <span className="oc-end">{cpu(task, online)}% CPU</span>
      </span>
    </button>
  )
}

export function Worktrees({ state, send }: Fleet) {
  const [query, change] = useState("")
  const matching = state.tasks.filter((t) =>
    [tickets[t.kind].title, t.model, t.branch, host(t), status(t, state.online)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  function select(action: Action) {
    if (action.type === "launch") change("")
    send(action)
  }
  return (
    <div className="oc-rail">
      <div className="oc-row oc-brand">
        <span>
          <Waves size={17} />
        </span>
        Harbor<span className="oc-end">Worktrees</span>
      </div>
      <NewTask state={state} send={select} />
      <SearchField
        size="sm"
        aria-label="Search worktrees"
        placeholder="Search worktrees"
        value={query}
        onValueChange={change}
      />
      <div className="oc-scroll">
        {matching.length === 0 && <p role="status">No worktrees found</p>}
        {[false, true].map((remote) => {
          const group = matching.filter((t) => t.remote === remote)
          const Icon = remote ? Server : Laptop
          return (
            group.length > 0 && (
              <section key={String(remote)}>
                <h3 className="oc-row">
                  <Icon size={15} />
                  {host(group[0])}
                  <span className="oc-end">{group.length}</span>
                </h3>
                {group.map((t) => (
                  <Worker
                    key={t.id}
                    task={t}
                    online={state.online}
                    active={state.selected === t.id}
                    select={() => select({ type: "choose", id: t.id })}
                  />
                ))}
              </section>
            )
          )
        })}
      </div>
      <div className="oc-runtime">
        <strong className="oc-row">
          <Server size={15} />
          Cloud 01
          <span className="oc-end" data-state={state.online ? "Complete" : "Failed"}>
            {state.online ? "Online" : "Offline"}
          </span>
        </strong>
        <Button size="sm" variant="secondary" onClick={() => send({ type: "network" })}>
          {state.online ? "Disconnect remote" : "Reconnect remote"}
        </Button>
      </div>
    </div>
  )
}
const states = {
  Offline: "idle",
  Running: "running",
  Paused: "waiting",
  Failed: "error",
  Complete: "complete",
} as const
export function Monitor({ state, send }: Fleet) {
  const agents = state.tasks.map((t) => ({
    id: String(t.id),
    name: t.branch,
    status: states[status(t, state.online)],
    details: (
      <div className="oc-agent">
        <strong>
          {tickets[t.kind].title} · {status(t, state.online)}
        </strong>
        <div>
          {host(t)} · {t.model} · {cpu(t, state.online)}% CPU
        </div>
        <div>
          {elapsed(t)}s · {t.spans.length} recorded steps
        </div>
      </div>
    ),
  }))
  return (
    <AgentNetwork
      title="Harbor workers"
      agents={agents}
      activeAgentId={String(state.selected)}
      onActiveAgentChange={(id) => send({ type: "choose", id: Number(id) })}
    />
  )
}
