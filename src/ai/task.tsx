"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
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
      <AdaptiveHeight>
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
      </AdaptiveHeight>
    </div>
  )
}

export { ContextMeter, type ContextMeterProps } from "./ContextMeter.js"
