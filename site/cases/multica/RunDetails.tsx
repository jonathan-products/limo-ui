import { Accordion, Button, Progress, SearchField, Table, type TaskStep } from "@limo-ui/react"
import { useState } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"
import type { Run, Issue, Desk } from "./dispatch"
import { brief, issueTitle, say, statement } from "./words"

const t = (text: string) => say("zh-CN", text)

// DiffViewer has fixed English column labels. Keep the immutable text snapshots,
// and compare these short, ordered plans by line with localized table headings.
export function PlanTable({ run, issue, desk }: { run: Run; issue: Issue; desk: Desk }) {
  const previous = desk.runs.find(
    (r) => r.issue === issue.id && r.revision === run.revision - 1 && r.output,
  )
  const lines = (snapshot?: Run) =>
    snapshot?.output?.split("\n").map((line, i) => {
      if (i === 0) return issueTitle("zh-CN", issue)
      if (i === 1) return brief("zh-CN", issue)
      if (i === 4) return statement("zh-CN", "revision", snapshot.revision)
      return t(line)
    }) ?? [issueTitle("zh-CN", issue)]
  const prior = lines(previous)
  const rows = lines(run).map((text, i) => ({ id: String(i), text, old: prior[i] }))
  return (
    <Table
      label={t("Acceptance plan") + " v" + run.revision}
      className="td-changes"
      rows={rows}
      columns={[
        { id: "item", label: "#", value: (r) => Number(r.id) + 1 },
        {
          id: "plan",
          label: t("Content"),
          value: (r) => r.text,
          render: (r) =>
            r.old === r.text ? (
              r.text
            ) : (
              <>
                {r.old && <del>{r.old}</del>}
                <ins>+ {r.text}</ins>
              </>
            ),
        },
      ]}
    />
  )
}

interface TaskProps {
  run: Run
  steps: TaskStep[]
  host: string
  pause?: () => void
  resume?: () => void
  retry?: () => void
}
export function WorkSteps({ run, steps, host, pause, resume, retry }: TaskProps) {
  const action = pause ?? resume ?? retry
  const label = t(pause ? "Pause task" : resume ? "Resume task" : "Retry task")
  const Icon = pause ? Pause : resume ? Play : RotateCcw
  const completed = steps.filter((s) => s.status === "complete").length
  return (
    <div className="td-steps">
      <div className="td-line">
        <strong>{host}</strong>
        <span>
          {completed} / {steps.length}
        </span>
        {action && (
          <Button aria-label={label} title={label} variant="secondary" size="sm" onClick={action}>
            <Icon size={14} />
            {label}
          </Button>
        )}
      </div>
      <Progress aria-label={t("Work time")} value={run.ticks} max={30} />
      <Accordion
        multiple
        headingLevel={3}
        items={steps.map((s) => ({
          value: s.id,
          label: (
            <span className="td-line">
              {s.label}
              <small>{t(s.status)}</small>
            </span>
          ),
          content: s.details,
        }))}
      />
    </div>
  )
}

export function StageTimes({ run, steps }: { run: Run; steps: TaskStep[] }) {
  const [filter, setFilter] = useState("")
  const matches = steps.filter((s) => String(s.label).includes(filter.trim()))
  return (
    <div className="td-steps">
      <strong>
        {t("Run")} {run.id} · {t("Work time")}
      </strong>
      <SearchField
        clearLabel={t("Clear search")}
        aria-label={t("Filter spans")}
        placeholder={t("Filter spans")}
        value={filter}
        onValueChange={setFilter}
      />
      {matches.length ? (
        <Accordion
          headingLevel={3}
          items={matches.map((s) => {
            const start = Number(s.id) * 10
            const duration = Math.min(10, Math.max(0, run.ticks - start))
            return {
              value: s.id,
              label: (
                <span className="td-line">
                  {s.label}
                  <small>{duration}s</small>
                </span>
              ),
              content: (
                <>
                  <div>
                    {t(s.status)} · {start}s – {start + duration}s
                  </div>
                  {s.details}
                </>
              ),
            }
          })}
        />
      ) : (
        <span role="status">{t("No matching stages")}</span>
      )}
    </div>
  )
}
