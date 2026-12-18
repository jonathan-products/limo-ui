"use client"
import type { ReactNode } from "react"
import { Check, ChevronDown, CircleAlert, Pause, Play, RotateCcw, Sparkles } from "lucide-react"
import { clsx } from "clsx"

export type TaskStep = {
  id: string
  label: ReactNode
  status: "pending" | "running" | "complete" | "error"
  details?: ReactNode
}
export interface AITaskProps {
  title: ReactNode
  icon?: ReactNode
  steps: readonly TaskStep[]
  paused?: boolean
  onPause?: () => void
  onResume?: () => void
  onRetry?: () => void
  className?: string
}

function TaskRow({ step }: { step: TaskStep }) {
  const icon =
    step.status === "complete" ? (
      <Check size={11} strokeWidth={3} />
    ) : step.status === "error" ? (
      <CircleAlert size={15} />
    ) : null
  const body = (
    <>
      <span className="limo-step-icon" aria-hidden>
        {icon}
      </span>
      <span className="limo-visually-hidden">{step.status}: </span>
      {step.label}
    </>
  )
  return (
    <li data-state={step.status}>
      {step.details ? (
        <details>
          <summary>
            {body}
            <ChevronDown size={14} />
          </summary>
          <div>{step.details}</div>
        </details>
      ) : (
        <div>{body}</div>
      )}
    </li>
  )
}
export function AITask({
  title,
  icon = <Sparkles size={18} />,
  steps,
  paused = false,
  onPause,
  onResume,
  onRetry,
  className,
}: AITaskProps) {
  const completed = steps.filter((s) => s.status === "complete").length
  const failed = steps.some((s) => s.status === "error")
  const done = steps.length === completed
  const replay = failed || done
  const control = replay ? onRetry : paused ? onResume : onPause
  const Action = replay ? RotateCcw : paused ? Play : Pause
  const actionName = replay ? (failed ? "Retry" : "Restart") : paused ? "Resume" : "Pause"
  return (
    <div className={clsx("limo-task", className)} data-paused={paused}>
      <div className="limo-task-head">
        {icon}
        <strong>{title}</strong>
        <span role="status">
          {completed} of {steps.length}
          {!done && paused ? " · Paused" : ""}
        </span>
        {control && (
          <button type="button" aria-label={actionName + " task"} onClick={control}>
            <Action size={14} />
          </button>
        )}
      </div>
      <ol>
        {steps.map((s) => (
          <TaskRow key={s.id} step={s} />
        ))}
      </ol>
    </div>
  )
}

export interface ContextMeterProps {
  max: number
  segments: readonly { label: string; value: number; color?: string }[]
  label?: string
  className?: string
}
const positive = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)
const format = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })
export function ContextMeter({ max, segments, label = "Context", className }: ContextMeterProps) {
  const limit = positive(max) || 1
  const total = segments.reduce((sum, s) => sum + positive(s.value), 0)
  const parts = segments.map((s, i) => ({
    ...s,
    color:
      s.color ??
      ["var(--limo-accent)", "var(--limo-success)", "var(--limo-warning)", "var(--limo-muted)"][i % 4],
  }))
  return (
    <div className={clsx("limo-context", className)}>
      <strong>{label}</strong>
      <div className="limo-capacity">
        {format.format(total)} <small>of {format.format(limit)}</small>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(total, limit)}
        aria-valuetext={total + " of " + limit}
        className="limo-meter"
      >
        {parts
          .filter((s) => positive(s.value))
          .map((s, i) => (
            <span key={i} style={{ backgroundColor: s.color, flex: positive(s.value) }} />
          ))}
        {limit > total && <span style={{ flex: limit - total }} />}
      </div>
      <div className="limo-key">
        {parts.map((s, i) => (
          <span key={i}>
            <i style={{ backgroundColor: s.color }} />
            <span>{s.label}</span> {format.format(positive(s.value))}
          </span>
        ))}
      </div>
    </div>
  )
}
