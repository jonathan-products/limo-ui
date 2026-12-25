"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import type { ReactNode } from "react"
import { Check, ChevronDown, CircleAlert, Pause, Play, RotateCcw, Sparkles } from "lucide-react"
import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ActivityFrame, type ActivityMotion } from "./activity.js"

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
  activity?: ActivityMotion
  className?: string
}

type TaskMessages = {
  status: Record<TaskStep["status"], string>
  progress: (completed: number, total: number) => string
  paused: string
  retry: string
  restart: string
  resume: string
  pause: string
}
const taskMessages = {
  en: {
    status: { pending: "pending", running: "running", complete: "complete", error: "error" },
    progress: (completed: number, total: number) => `${completed} of ${total}`,
    paused: " · Paused",
    retry: "Retry task",
    restart: "Restart task",
    resume: "Resume task",
    pause: "Pause task",
  },
  "zh-CN": {
    status: { pending: "等待中", running: "运行中", complete: "已完成", error: "错误" },
    progress: (completed: number, total: number) => `已完成 ${completed}/${total}`,
    paused: " · 已暂停",
    retry: "重试任务",
    restart: "重新启动任务",
    resume: "继续任务",
    pause: "暂停任务",
  },
} satisfies Record<LimoLocale, TaskMessages>

function TaskRow({ step, messages }: { step: TaskStep; messages: TaskMessages }) {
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
      <span className="limo-visually-hidden">{messages.status[step.status]}: </span>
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
  activity = false,
  className,
}: AITaskProps) {
  const { locale } = useLimoLocale()
  const messages = taskMessages[locale]
  const completed = steps.filter((s) => s.status === "complete").length
  const failed = steps.some((s) => s.status === "error")
  const done = steps.length === completed
  const running = !paused && steps.some((s) => s.status === "running")
  const replay = failed || done
  const control = replay ? onRetry : paused ? onResume : onPause
  const Action = replay ? RotateCcw : paused ? Play : Pause
  const actionName = replay
    ? failed
      ? messages.retry
      : messages.restart
    : paused
      ? messages.resume
      : messages.pause
  return (
    <ActivityFrame activity={activity} active={running}>
      <div className={clsx("limo-task", className)} data-paused={paused}>
        <AdaptiveHeight>
          <div className="limo-task-head">
            {icon}
            <strong>{title}</strong>
            <span role="status">
              {messages.progress(completed, steps.length)}
              {!done && paused ? messages.paused : ""}
            </span>
            {control && (
              <button type="button" aria-label={actionName} onClick={control}>
                <Action size={14} />
              </button>
            )}
          </div>
          <ol>
            {steps.map((s) => (
              <TaskRow key={s.id} step={s} messages={messages} />
            ))}
          </ol>
        </AdaptiveHeight>
      </div>
    </ActivityFrame>
  )
}

export { ContextMeter, type ContextMeterProps } from "./ContextMeter.js"
