import { Button, Dialog, RunTrace, ToolApproval } from "@limo-ui/react"
import {
  Activity,
  Check,
  CircleDot,
  CircleAlert,
  GitPullRequest,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import type { Command, Issue, Job } from "./model"
import { useRef, useState } from "react"

export type Session = { issue: Issue; job: Job; run: (command: Command) => void }
export const labels = {
  idle: "Not started",
  running: "Working",
  paused: "Paused",
  review: "Ready for review",
  rejected: "Changes requested",
  testing: "Checking files",
  failed: "Checks failed",
  passed: "Checks passed",
}
const plan = ["Inspect source and tests", "Reproduce the issue", "Prepare a patch"]

function History({ job }: { job: Job }) {
  const spans = job.history.map((event, i) => ({
    ...event,
    id: String(i),
    details: event.detail,
    startMs: job.history.slice(0, i).reduce((total, item) => total + item.durationMs, 0),
  }))
  return (
    <Dialog
      className="pw-modal pw-history"
      title="Run history"
      description="Simulated tool events · Select an event to inspect its result."
      trigger={
        <Button variant="ghost" size="sm">
          <Activity size={15} />
          Run history
        </Button>
      }
    >
      <RunTrace title="Tool calls" spans={spans} />
    </Dialog>
  )
}

export function Agent({ issue, job }: Session) {
  const { step, phase, revision } = job
  const applied = ["testing", "failed", "passed"].includes(phase)
  return (
    <article className="pw-agent" aria-label="Issue and agent">
      <div className="pw-issue">
        <div className="pw-flex pw-meta">
          <CircleDot size={16} />
          Issue #{issue.id}
          <span className="pw-end">{issue.age} ago</span>
        </div>
        <h2>{issue.title}</h2>
        <div className="pw-flex pw-muted">
          <span className="pw-avatar">
            {issue.author
              .split(" ")
              .map((part) => part[0])
              .join("")}
          </span>
          {issue.author}
        </div>
        <p>{issue.context}</p>
        <strong>Expected behavior</strong>
        <p>{issue.expected}</p>
      </div>
      <div className="pw-plan">
        <div className="pw-flex">
          <span className="pw-star">
            <Sparkles size={17} />
          </span>
          <h3>Agent plan</h3>
          <small className="pw-end">{step} of 3</small>
        </div>
        <ol>
          {plan.map((label, i) => (
            <li key={label} data-state={i < step ? "done" : i === step ? phase : "waiting"}>
              <span>{i < step ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
              <div>
                {label}
                {i === 0 && <small>{issue.files.map((f) => f.path.split("/")[1]).join(" · ")}</small>}
                {i === 1 && i < step && <small>Confirmed on the original files</small>}
                {i === 2 && i < step && <small>2 files · Revision {revision}</small>}
              </div>
            </li>
          ))}
        </ol>
        <div className="pw-flex pw-plan-foot">
          <span className="pw-status" data-phase={phase} role="status">
            {labels[phase]}
          </span>
          <History job={job} />
        </div>
      </div>
      <div className="pw-result" data-phase={phase}>
        {phase === "failed" ? <CircleAlert size={17} /> : <GitPullRequest size={17} />}
        <div>
          <strong>
            {applied
              ? "Applied to working tree"
              : phase === "rejected"
                ? "Patch rejected"
                : step === 3
                  ? "Patch prepared"
                  : "Local workspace"}
          </strong>
          <p>
            {phase === "failed"
              ? job.history.at(-1)?.detail
              : phase === "passed"
                ? "All checks passed. Both files match the approved revision."
                : phase === "testing"
                  ? "Checking both files against the approved revision…"
                  : phase === "rejected"
                    ? "Your files are unchanged. " +
                      (revision === 1
                        ? "Revise the implementation and add an edge case."
                        : "Recheck this revision to review it again.")
                    : step === 3
                      ? job.rechecking
                        ? "Rechecked revision 2. No new edits."
                        : revision === 2
                          ? "Revised the implementation and added an edge case."
                          : "Review the fix and regression test before applying them."
                      : "The agent can prepare edits. Only you can apply them."}
          </p>
        </div>
      </div>
    </article>
  )
}

function Approval({ job, issue, run, openNotes }: Session & { openNotes: number }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      className="pw-modal"
      title="Review patch"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button className="pw-primary">
          <ShieldCheck size={16} />
          Review &amp; apply
        </Button>
      }
    >
      <p>
        {issue.title} · Revision {job.revision}
      </p>
      <div className="pw-files">
        {issue.files.map((file) => (
          <code key={file.path}>{file.path}</code>
        ))}
      </div>
      {openNotes > 0 && (
        <p role="status">
          {openNotes} open {openNotes === 1 ? "comment remains" : "comments remain"} in the local review
          history.
        </p>
      )}
      <ToolApproval
        request={{
          id: issue.id + "-" + job.revision,
          tool: "Apply 2 files",
          risk: "low",
          summary:
            "Approve to update this simulated working tree and check both files. Reject to leave the tree unchanged.",
        }}
        onDecision={({ decision }) => {
          setOpen(false)
          run(decision)
        }}
      />
    </Dialog>
  )
}

export function Action(props: Session & { openNotes: number }) {
  const { job, run } = props
  const reset = useRef<HTMLButtonElement>(null)
  const [confirm, setConfirm] = useState(false)
  if (job.phase === "review") return <Approval {...props} />
  if (job.phase === "testing") return <Button disabled>Checking files…</Button>
  if (job.phase === "passed")
    return (
      <Dialog
        className="pw-modal"
        open={confirm}
        onOpenChange={setConfirm}
        initialFocus={reset}
        title="Reset task?"
        description="Restore the original files and remove all comments and events for this task."
        trigger={
          <Button variant="secondary">
            <RotateCcw size={15} />
            Reset task
          </Button>
        }
      >
        <div className="pw-flex pw-end">
          <Button ref={reset} variant="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setConfirm(false)
              run("reset")
            }}
          >
            Reset task
          </Button>
        </div>
      </Dialog>
    )
  const actions = {
    idle: ["start", "Start agent"],
    running: ["pause", "Pause"],
    paused: ["resume", "Resume"],
    rejected: ["revise", job.revision === 1 ? "Revise patch" : "Recheck patch"],
    failed: ["retry", "Retry tests"],
  } as const
  const [command, label] = actions[job.phase]
  return (
    <Button className="pw-primary" onClick={() => run(command)}>
      {command === "pause" ? <Pause size={15} /> : <Play size={15} />}
      {label}
    </Button>
  )
}
