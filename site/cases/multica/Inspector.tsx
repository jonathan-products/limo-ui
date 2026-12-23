import { brief, issueTitle, say, stageLabels, statement, type Locale } from "./words"
import { PlanTable, WorkSteps } from "./RunDetails"
import type { Issue } from "./dispatch"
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

export function Delivery({
  run,
  locale,
  issue,
  desk,
}: {
  run: Run
  locale: Locale
  issue: Issue
  desk: Desk
}) {
  if (locale === "zh-CN") return <PlanTable issue={issue} run={run} desk={desk} />
  return <DiffViewer label={"Acceptance plan v" + run.revision} before={run.before} after={run.output!} />
}
function stepsFor(run: Run, desk: Desk, locale: Locale): TaskStep[] {
  const t = (v: string) => say(locale, v)
  const agent = profile(run.agent)
  const parent = desk.runs.find((r) => r.id === run.parent)
  const context = parent
    ? statement(locale, "prior", parent.agent, parent.id) + " · " + t(parent.state)
    : t("Start from the issue brief.")
  return stages.map((label, index) => ({
    id: String(index),
    label: t(label),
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
    details: [context, t(agent.task), t(agent.check)][index],
  }))
}
function Execution({
  locale,
  issue,
  run,
  desk,
  send,
  history,
}: { run: Run; history: boolean; issue: Issue } & Pick<Workspace, "desk" | "send" | "locale">) {
  const t = (v: string) => say(locale, v)
  const agent = profile(run.agent)
  const offline = desk.offline.includes(run.agent)
  const steps = stepsFor(run, desk, locale)
  const parent = desk.runs.find((r) => r.id === run.parent)
  const id = run.id
  const active = !history
  const pause = active && run.state === "Running" ? () => send({ type: "pause", run: id }) : undefined
  const resume = active && run.state === "Paused" ? () => send({ type: "resume", run: id }) : undefined
  const retry = active && run.state === "Failed" ? () => send({ type: "retry", run: id }) : undefined
  const heading = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Recover focus when a completed, retried or reviewed action disappears.
    if (document.activeElement === document.body) heading.current?.focus()
  }, [id, run.state])
  return (
    <>
      <div className="td-line" tabIndex={-1} ref={heading}>
        <strong className="td-run">
          <Face name={run.agent} />
          {run.agent} · {t("Run")} {id}
        </strong>
        <State locale={locale} run={run} />
      </div>
      {parent && (
        <div className="td-previous">
          <Face name={parent.agent} />
          <span>
            {parent.agent} · {t("Run")} {parent.id} <ArrowRight size={12} /> {run.agent}
          </span>
          <span>
            {t(parent.state)} · {parent.ticks}s
          </span>
        </div>
      )}
      {locale === "zh-CN" ? (
        <WorkSteps
          key={id}
          run={run}
          steps={steps}
          host={agent.host}
          pause={pause}
          resume={resume}
          retry={retry}
        />
      ) : (
        <AITask
          key={id}
          title={agent.host}
          icon={<RadioTower size={16} />}
          steps={steps}
          paused={run.state === "Paused"}
          onPause={pause}
          onResume={resume}
          onRetry={retry}
        />
      )}
      {active && run.state === "Running" && (
        <div className="td-line">
          <span>
            {statement(locale, "stage", Math.floor(run.ticks / 10) + 1)} · {run.ticks}s
          </span>
          <Button size="sm" variant="secondary" onClick={() => send({ type: "advance", run: id })}>
            <FastForward size={14} />
            {t("Next stage")}
          </Button>
        </div>
      )}
      {run.state === "Failed" && (
        <p role="alert">
          {t("Report fixture missing.")} {active && t("Retry to rebuild it from local samples.")}
        </p>
      )}
      {run.state === "Queued" && (
        <div className="td-line">
          {offline ? (
            <>
              <span>{statement(locale, "offline", agent.host)}</span>
              <Button onClick={() => send({ type: "power", agent: run.agent })}>
                {t("Connect")} {agent.host}
              </Button>
            </>
          ) : (
            <span>{statement(locale, "waiting", run.agent)}</span>
          )}
        </div>
      )}
      {run.output && (
        <>
          <strong>
            {t("Acceptance plan")} · v{run.revision}
          </strong>
          <Delivery run={run} locale={locale} issue={issue} desk={desk} />
          {active && run.state === "Review" && (
            <div className="td-line">
              <Button variant="secondary" onClick={() => send({ type: "reject", run: id })}>
                {t("Reject & redo")}
              </Button>
              <Button onClick={() => send({ type: "approve", run: id })}>{t("Approve")}</Button>
            </div>
          )}
        </>
      )}
      <RunTrace
        key={"trace" + id}
        title={t("Run") + " " + id + " · " + t("Work time")}
        labels={locale === "zh-CN" ? stageLabels : undefined}
        spans={steps.map((s, i) => ({
          ...s,
          name: t(stages[i]),
          keywords: [
            stages[i] + " " + s.status,
            say("zh-CN", stages[i]) + " " + stageLabels.status[s.status],
          ],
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
export function Inspector({ locale, desk, send, inspect, selected, open, close, finalFocus }: Props) {
  const t = (v: string) => say(locale, v)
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
      title={keyOf(issue.id) + " / " + t(issue.project)}
      className="td-panel"
      closeLabel={t("Close issue")}
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      finalFocus={finalFocus}
      initialFocus={anchor}
    >
      <div className="td-detail">
        <h2 ref={anchor} tabIndex={-1}>
          {issueTitle(locale, issue)}
        </h2>
        <p>{brief(locale, issue)}</p>
        {history ? (
          <Button variant="secondary" onClick={() => inspect(issue.id)}>
            {t("View current issue")} <ArrowRight size={14} />
          </Button>
        ) : (
          run?.state !== "Approved" && (
            <label className="td-field">
              {t(run ? "Hand off to" : "Assign agent")}
              <Select
                aria-label={t("Issue agent")}
                value={owner(desk, issue.id)}
                options={[{ value: "Unassigned", label: t("Unassigned") }, ...agentOptions]}
                onValueChange={(to) => send({ type: "move", id: issue.id, to })}
              />
            </label>
          )
        )}
        <AdaptiveHeight contentClassName="td-detail">
          <div role="status" className="limo-visually-hidden">
            {run ? run.agent + " · " + t(run.state) : t("Unassigned")}
          </div>
          {run ? (
            <Execution locale={locale} issue={issue} run={run} desk={desk} send={send} history={history} />
          ) : (
            <p>{t("Pick an agent to start a run. Offline work waits in the queue.")}</p>
          )}
        </AdaptiveHeight>
        {runs.length > 1 && (
          <section className="td-detail">
            <strong>{t("Issue history")}</strong>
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
                  {t("Run")} {r.id} · {r.agent}
                  <State locale={locale} run={r} />
                </button>
              ))}
          </section>
        )}
      </div>
    </Drawer>
  )
}
