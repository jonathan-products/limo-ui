import { copy } from "./copy"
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
  runtimeCopy,
  type Locale,
  type State,
  type Action,
  type Task,
  type Launch,
} from "./runtime"

export type Fleet = { locale: Locale; state: State; send: (action: Action) => void }
const icons = {
  Running: CircleDashed,
  Paused: CirclePause,
  Complete: CircleCheck,
  Failed: CircleAlert,
  Offline: CloudOff,
}
export function Stage({ task, online, locale }: { task: Task; online: boolean; locale: Locale }) {
  const value = status(task, online)
  const Icon = icons[value]
  return (
    <span className="oc-row oc-status" data-state={value}>
      <Icon size={14} />
      {runtimeCopy(locale).phase[value]}
    </span>
  )
}
function NewTask({ state, send, locale }: Fleet) {
  const c = copy[locale],
    { tickets } = runtimeCopy(locale)
  const [open, setOpen] = useState(false)
  const [job, set] = useState<Launch>({ kind: "fare", remote: false, model: "Atlas", fail: false })
  const options = Object.entries(tickets).map(([value, { title }]) => ({ value, label: title }))
  const blocked = job.remote && !state.online
  return (
    <Dialog
      title={c.newTree}
      closeLabel={c.close}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" className="oc-new" variant="secondary">
          <Plus size={16} />
          {c.newTask}
        </Button>
      }
    >
      <div className="oc-launch" lang={locale}>
        <strong>Harbor / {c.ticket}</strong>
        <Select
          aria-label={c.ticket}
          options={options}
          value={job.kind}
          onValueChange={(kind) => set({ ...job, kind: kind as Launch["kind"] })}
        />
        <p>{tickets[job.kind].prompt}</p>
        <span className="oc-row">
          <GitBranch size={14} />
          fix/{job.kind}-{state.tasks.length + 1}
        </span>
        <strong>{c.model}</strong>
        <Select
          aria-label={c.model}
          options={["Atlas", "Swift"].map((value) => ({ value, label: value }))}
          value={job.model}
          onValueChange={(model) => set({ ...job, model: model as Launch["model"] })}
        />
        <strong>{c.runtime}</strong>
        <Select
          aria-label={c.runtime}
          options={[
            { value: "local", label: runtimeCopy(locale).local },
            { value: "remote", label: "Cloud 01" },
          ]}
          value={job.remote ? "remote" : "local"}
          onValueChange={(value) => set({ ...job, remote: value === "remote" })}
        />
        <Switch label={c.failFirst} checked={job.fail} onCheckedChange={(fail) => set({ ...job, fail })} />
        {blocked ? (
          <Button variant="secondary" onClick={() => send({ type: "network" })}>
            {c.connect}
          </Button>
        ) : (
          <p>{c.privacy}</p>
        )}
        <Button
          disabled={blocked}
          onClick={() => {
            send({ type: "launch", ...job })
            setOpen(false)
          }}
        >
          {c.launch}
        </Button>
      </div>
    </Dialog>
  )
}

function Worker({
  locale,
  task,
  online,
  active,
  select,
}: {
  locale: Locale
  task: Task
  online: boolean
  active: boolean
  select: () => void
}) {
  return (
    <button className="oc-worker" aria-current={active ? "true" : undefined} onClick={select}>
      <span className="oc-row">
        <strong>{runtimeCopy(locale).tickets[task.kind].title}</strong>
        <Stage locale={locale} task={task} online={online} />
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

export function Worktrees({ state, send, locale }: Fleet) {
  const c = copy[locale]
  const [query, change] = useState("")
  const matching = state.tasks.filter((t) =>
    [
      t.model,
      t.branch,
      ...(["en", "zh-CN"] as const).flatMap((language) => [
        runtimeCopy(language).tickets[t.kind].title,
        host(t, language),
        runtimeCopy(language).phase[status(t, state.online)],
      ]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  function select(action: Action) {
    if (action.type === "launch") change("")
    send(action)
  }
  return (
    <div className="oc-rail" lang={locale}>
      <div className="oc-row oc-brand">
        <span>
          <Waves size={17} />
        </span>
        Harbor<span className="oc-end">{c.worktrees}</span>
      </div>
      <NewTask locale={locale} state={state} send={select} />
      <SearchField
        size="sm"
        aria-label={c.search}
        clearLabel={c.clear}
        placeholder={c.search}
        value={query}
        onValueChange={change}
      />
      <div className="oc-scroll">
        {matching.length === 0 && <p role="status">{c.none}</p>}
        {[false, true].map((remote) => {
          const group = matching.filter((t) => t.remote === remote)
          const Icon = remote ? Server : Laptop
          return (
            group.length > 0 && (
              <section key={String(remote)}>
                <h3 className="oc-row">
                  <Icon size={15} />
                  {host(group[0], locale)}
                  <span className="oc-end">{group.length}</span>
                </h3>
                {group.map((t) => (
                  <Worker
                    locale={locale}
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
            {state.online ? c.online : runtimeCopy(locale).phase.Offline}
          </span>
        </strong>
        <Button size="sm" variant="secondary" onClick={() => send({ type: "network" })}>
          {state.online ? c.disconnect : c.reconnectRemote}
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
export function Monitor({ state, send, locale }: Fleet) {
  const c = copy[locale],
    { tickets, phase, seconds } = runtimeCopy(locale)
  const agents = state.tasks.map((t) => ({
    id: String(t.id),
    name: t.branch,
    status: states[status(t, state.online)],
    details: (
      <div className="oc-agent">
        <strong>
          {tickets[t.kind].title} · {phase[status(t, state.online)]}
        </strong>
        <div>
          {host(t, locale)} · {t.model} · {cpu(t, state.online)}% CPU
        </div>
        <div>
          {elapsed(t)}
          {seconds} · {t.spans.length}
          {c.recorded}
        </div>
      </div>
    ),
  }))
  return (
    <AgentNetwork
      title={c.workers}
      agents={agents}
      activeAgentId={String(state.selected)}
      onActiveAgentChange={(id) => send({ type: "choose", id: Number(id) })}
    />
  )
}
