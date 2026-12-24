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
import { useCaseCopy, issueCopy, eventCopy } from "./copy"
import type { Command, Issue, Job } from "./model"
import { useRef, useState } from "react"

export type Session = { issue: Issue; job: Job; run: (command: Command) => void }
const plan = ["inspect", "reproduce", "prepare"] as const

function History({ job, issue }: { job: Job; issue: Issue }) {
  const { locale, m } = useCaseCopy()
  const spans = job.history.map((event, i) => ({
    ...eventCopy(event, issue, locale),
    id: String(i),
    details: eventCopy(event, issue, locale).detail,
    startMs: job.history.slice(0, i).reduce((total, item) => total + item.durationMs, 0),
  }))
  return (
    <Dialog
      className="pw-modal pw-history"
      title={m.history}
      closeLabel={m.close}
      description={m.historyDescription}
      trigger={
        <Button variant="ghost" size="sm">
          <Activity size={15} />
          {m.history}
        </Button>
      }
    >
      <RunTrace title={m.toolCalls} spans={spans} />
    </Dialog>
  )
}

export function Agent({ issue, job }: Session) {
  const { locale, m } = useCaseCopy()
  const display = issueCopy(issue, locale)
  const { step, phase, revision } = job
  const applied = ["testing", "failed", "passed"].includes(phase)
  return (
    <article className="pw-agent" aria-label={m.issueAndAgent}>
      <div className="pw-issue">
        <div className="pw-flex pw-meta">
          <CircleDot size={16} />
          {m.issue} #{issue.id}
          <span className="pw-end">
            {locale === "en"
              ? issue.age + " ago"
              : issue.age.replace("m", " 分钟").replace("h", " 小时") + "前"}
          </span>
        </div>
        <h2>{display.title}</h2>
        <div className="pw-flex pw-muted">
          <span className="pw-avatar">
            {issue.author
              .split(" ")
              .map((part) => part[0])
              .join("")}
          </span>
          {issue.author}
        </div>
        <p>{display.context}</p>
        <strong>{m.expected}</strong>
        <p>{display.expected}</p>
      </div>
      <div className="pw-plan">
        <div className="pw-flex">
          <span className="pw-star">
            <Sparkles size={17} />
          </span>
          <h3>{m.plan}</h3>
          <small className="pw-end">{locale === "en" ? `${step} of 3` : `${step} / 3`}</small>
        </div>
        <ol>
          {plan.map((label, i) => (
            <li key={label} data-state={i < step ? "done" : i === step ? phase : "waiting"}>
              <span>{i < step ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
              <div>
                {m[label]}
                {i === 0 && <small>{issue.files.map((f) => f.path.split("/")[1]).join(" · ")}</small>}
                {i === 1 && i < step && <small>{m.reproduced}</small>}
                {i === 2 && i < step && (
                  <small>
                    {locale === "en" ? `2 files · Revision ${revision}` : `2 个文件 · 修订版本 ${revision}`}
                  </small>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="pw-flex pw-plan-foot">
          <span className="pw-status" data-phase={phase} role="status">
            {m[phase]}
          </span>
          <History job={job} issue={issue} />
        </div>
      </div>
      <div className="pw-result" data-phase={phase}>
        {phase === "failed" ? <CircleAlert size={17} /> : <GitPullRequest size={17} />}
        <div>
          <strong>
            {applied
              ? m.applied
              : phase === "rejected"
                ? m.patchRejected
                : step === 3
                  ? m.patchPrepared
                  : m.localWorkspace}
          </strong>
          <p>
            {phase === "failed"
              ? job.history.at(-1) && eventCopy(job.history.at(-1)!, issue, locale).detail
              : phase === "passed"
                ? m.checksPassed
                : phase === "testing"
                  ? m.checking
                  : phase === "rejected"
                    ? m.unchanged + (revision === 1 ? m.reviseImplementation : m.recheckRevision)
                    : step === 3
                      ? job.rechecking
                        ? m.rechecked
                        : revision === 2
                          ? m.revised
                          : m.reviewBeforeApply
                      : m.onlyYouApply}
          </p>
        </div>
      </div>
    </article>
  )
}

function Approval({ job, issue, run, openNotes }: Session & { openNotes: number }) {
  const { locale, m } = useCaseCopy()
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      className="pw-modal"
      title={m.reviewPatch}
      closeLabel={m.close}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button className="pw-primary">
          <ShieldCheck size={16} />
          {m.reviewApply}
        </Button>
      }
    >
      <p>
        {issueCopy(issue, locale).title} · {m.revision} {job.revision}
      </p>
      <div className="pw-files">
        {issue.files.map((file) => (
          <code key={file.path}>{file.path}</code>
        ))}
      </div>
      {openNotes > 0 && (
        <p role="status">
          {locale === "en"
            ? `${openNotes} open ${openNotes === 1 ? "comment remains" : "comments remain"} in the local review history.`
            : `本地审查历史中还有 ${openNotes} 条未解决评论。`}
        </p>
      )}
      <ToolApproval
        request={{
          id: issue.id + "-" + job.revision,
          tool: m.applyFiles,
          risk: "low",
          summary: m.approvalSummary,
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
  const { m } = useCaseCopy()
  const { job, run } = props
  const reset = useRef<HTMLButtonElement>(null)
  const [confirm, setConfirm] = useState(false)
  if (job.phase === "review") return <Approval {...props} />
  if (job.phase === "testing") return <Button disabled>{m.checkingFiles}</Button>
  if (job.phase === "passed")
    return (
      <Dialog
        className="pw-modal"
        open={confirm}
        onOpenChange={setConfirm}
        initialFocus={reset}
        title={m.resetQuestion}
        closeLabel={m.close}
        description={m.resetDescription}
        trigger={
          <Button variant="secondary">
            <RotateCcw size={15} />
            {m.reset}
          </Button>
        }
      >
        <div className="pw-flex pw-end">
          <Button ref={reset} variant="secondary" onClick={() => setConfirm(false)}>
            {m.cancel}
          </Button>
          <Button
            onClick={() => {
              setConfirm(false)
              run("reset")
            }}
          >
            {m.reset}
          </Button>
        </div>
      </Dialog>
    )
  const actions = {
    idle: ["start", m.start],
    running: ["pause", m.pause],
    paused: ["resume", m.resume],
    rejected: ["revise", job.revision === 1 ? m.revisePatch : m.recheckPatch],
    failed: ["retry", m.retry],
  } as const
  const [command, label] = actions[job.phase]
  return (
    <Button className="pw-primary" onClick={() => run(command)}>
      {command === "pause" ? <Pause size={15} /> : <Play size={15} />}
      {label}
    </Button>
  )
}
