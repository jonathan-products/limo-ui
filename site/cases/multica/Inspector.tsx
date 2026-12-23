import { useLayoutEffect, useRef, type RefObject } from "react"
import {
  AdaptiveHeight,
  AITask,
  Button,
  DiffViewer,
  Drawer,
  RunTrace,
  Select,
  type TaskStep,
} from "@limo-ui/react"
import { ArrowRight, FastForward, RadioTower } from "lucide-react"
import { agentOptions, Face, State, type Workspace } from "./Board"
import { current, keyOf, owner, profile, stages, type Desk, type Run } from "./dispatch"

export function Delivery({ run }: { run: Run }) {
  return <DiffViewer label={"Acceptance plan v" + run.revision} before={run.before} after={run.output!} />
}
function stepsFor(run: Run, desk: Desk): TaskStep[] {
  const agent = profile(run.agent)
  const parent = desk.runs.find((r) => r.id === run.parent)
  const context = parent
    ? "Continues run " + parent.id + " by " + parent.agent + " · " + parent.state
    : "Start from the issue brief."
  return stages.map((label, index) => ({
    id: String(index),
    label,
    status:
      run.ticks >= (index + 1) * 10
        ? "complete"
        : run.ticks < index * 10
          ? "pending"
          : run.state === "Failed"
            ? "error"
            : run.state === "Running"
              ? "running"
              : "pending",
    details: [context, agent.task, agent.check][index],
  }))
}
function Execution({
  run,
  desk,
  send,
  history,
}: { run: Run; history: boolean } & Pick<Workspace, "desk" | "send">) {
  const agent = profile(run.agent)
  const offline = desk.offline.includes(run.agent)
  const steps = stepsFor(run, desk)
  const id = run.id
  const active = !history
  return (
    <>
      <div className="td-line">
        <strong className="td-run">
          <Face name={run.agent} />
          {run.agent} · Run {id}
        </strong>
        <State run={run} />
      </div>
      <AITask
        key={id}
        title={agent.host}
        icon={<RadioTower size={16} />}
        steps={steps}
        paused={run.state === "Paused"}
        onPause={active && run.state === "Running" ? () => send({ type: "pause", run: id }) : undefined}
        onResume={active && run.state === "Paused" ? () => send({ type: "resume", run: id }) : undefined}
        onRetry={active && run.state === "Failed" ? () => send({ type: "retry", run: id }) : undefined}
      />
      {active && run.state === "Running" && (
        <div className="td-line">
          <span>
            Step {Math.floor(run.ticks / 10) + 1} of 3 · {run.ticks}s
          </span>
          <Button size="sm" variant="secondary" onClick={() => send({ type: "advance", run: id })}>
            <FastForward size={14} />
            Next stage
          </Button>
        </div>
      )}
      {run.state === "Failed" && (
        <p role="alert">Report fixture missing. {active && "Retry to rebuild it from local samples."}</p>
      )}
      {run.state === "Queued" && (
        <div className="td-line">
          {offline ? (
            <>
              <span>{agent.host} is offline.</span>
              <Button onClick={() => send({ type: "power", agent: run.agent })}>
                Connect {agent.host}
              </Button>
            </>
          ) : (
            <span>Waiting for {run.agent} to finish the current run.</span>
          )}
        </div>
      )}
      {run.output && (
        <>
          <strong>Acceptance plan · v{run.revision}</strong>
          <Delivery run={run} />
          {active && run.state === "Review" && (
            <div className="td-line">
              <Button variant="secondary" onClick={() => send({ type: "reject", run: id })}>
                Reject & redo
              </Button>
              <Button onClick={() => send({ type: "approve", run: id })}>Approve</Button>
            </div>
          )}
        </>
      )}
      <RunTrace
        key={"trace" + id}
        title={"Run " + id + " · Work time"}
        spans={steps.map((s, i) => ({
          ...s,
          name: stages[i],
          startMs: i * 10000,
          durationMs: Math.min(10, Math.max(0, run.ticks - i * 10)) * 1000,
        }))}
      />
    </>
  )
}

export type Selection = { issue: number; run?: number }
interface Props extends Workspace {
  selected: Selection
  open: boolean
  close: () => void
  finalFocus: RefObject<HTMLElement | null>
}
export function Inspector({ desk, send, inspect, selected, open, close, finalFocus }: Props) {
  const issue = desk.issues.find((i) => i.id === selected.issue)!
  const latest = current(desk, issue.id)
  const run = selected.run ? desk.runs.find((r) => r.id === selected.run) : latest
  const history = run !== latest
  const runs = desk.runs.filter((r) => r.issue === issue.id)
  const anchor = useRef<HTMLHeadingElement>(null)
  const drawer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!open) return
    if (drawer.current) drawer.current.scrollTop = 0
    anchor.current?.focus({ preventScroll: true })
  }, [selected, open])
  return (
    <Drawer
      ref={drawer}
      title={keyOf(issue.id) + " / " + issue.project}
      className="td-panel"
      closeLabel="Close issue"
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      finalFocus={finalFocus}
      initialFocus={anchor}
    >
      <div className="td-detail">
        <h2 ref={anchor} tabIndex={-1}>
          {issue.title}
        </h2>
        <p>{issue.check}</p>
        {history ? (
          <Button variant="secondary" onClick={() => inspect(issue.id)}>
            View current issue <ArrowRight size={14} />
          </Button>
        ) : (
          run?.state !== "Approved" && (
            <label className="td-field">
              {run ? "Hand off to" : "Assign agent"}
              <Select
                aria-label="Issue agent"
                value={owner(desk, issue.id)}
                options={[{ value: "Unassigned", label: "Unassigned" }, ...agentOptions]}
                onValueChange={(to) => send({ type: "move", id: issue.id, to })}
              />
            </label>
          )
        )}
        <AdaptiveHeight contentClassName="td-detail">
          <div role="status" className="limo-visually-hidden">
            {run ? run.agent + " · " + run.state : "Unassigned"}
          </div>
          {run ? (
            <Execution run={run} desk={desk} send={send} history={history} />
          ) : (
            <p>Pick an agent to start a run. Offline work waits in the queue.</p>
          )}
        </AdaptiveHeight>
        {runs.length > 1 && (
          <section className="td-detail">
            <strong>Issue history</strong>
            {runs
              .slice()
              .reverse()
              .map((r) => (
                <button
                  className="td-row"
                  type="button"
                  key={r.id}
                  aria-current={r === run}
                  onClick={() => inspect(issue.id, r.id)}
                >
                  <Face name={r.agent} />
                  Run {r.id} · {r.agent}
                  <State run={r} />
                </button>
              ))}
          </section>
        )}
      </div>
    </Drawer>
  )
}
