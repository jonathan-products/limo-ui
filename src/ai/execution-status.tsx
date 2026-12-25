"use client"

import { useLimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { ArrowRight } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Badge, Progress, Spinner, type Tone } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"
import { ActivityFrame, type ActivityMotion } from "./activity.js"
import { ThinkingOrb } from "./ThinkingOrb.js"

export type AgentRunStatus =
  "idle" | "queued" | "running" | "waiting" | "completed" | "failed" | "cancelled"

const executionCopyEn = {
  idle: "Idle",
  queued: "Queued",
  running: "Running",
  waiting: "Waiting",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  activity: "Agent activity",
  toolCalls: "Tool calls",
  noTools: "No tool calls",
  input: "Input",
  toolInput: "Tool input",
  noInput: "No input",
  output: "Output",
  toolOutput: "Tool output",
  noOutput: "No output",
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  handoff: "Agent handoff",
  to: "to",
  acceptHandoff: "Accept handoff",
  decline: "Decline",
  backgroundTasks: "Background tasks",
  filterTasks: "Filter tasks",
  all: "All",
  active: "Active",
  retry: "Retry",
  cancel: "Cancel",
  noActive: "No active tasks",
  noTasks: "No tasks",
}
const executionCopy = {
  en: executionCopyEn,
  "zh-CN": {
    idle: "空闲",
    queued: "排队中",
    running: "运行中",
    waiting: "等待中",
    completed: "已完成",
    failed: "失败",
    cancelled: "已取消",
    activity: "智能体活动",
    toolCalls: "工具调用",
    noTools: "暂无工具调用",
    input: "输入",
    toolInput: "工具输入",
    noInput: "无输入",
    output: "输出",
    toolOutput: "工具输出",
    noOutput: "无输出",
    pending: "待处理",
    accepted: "已接受",
    declined: "已拒绝",
    handoff: "智能体交接",
    to: "至",
    acceptHandoff: "接受交接",
    decline: "拒绝",
    backgroundTasks: "后台任务",
    filterTasks: "筛选任务",
    all: "全部",
    active: "进行中",
    retry: "重试",
    cancel: "取消",
    noActive: "暂无进行中任务",
    noTasks: "暂无任务",
  },
} satisfies Record<"en" | "zh-CN", Record<keyof typeof executionCopyEn, string>>

const statusTone: Record<AgentRunStatus, Tone> = {
  idle: "neutral",
  queued: "neutral",
  running: "accent",
  waiting: "warning",
  completed: "success",
  failed: "danger",
  cancelled: "neutral",
}

export function ExecutionBadge({ status }: { status: AgentRunStatus }) {
  const { locale } = useLimoLocale()
  return <Badge tone={statusTone[status]}>{executionCopy[locale][status]}</Badge>
}

export interface AgentActivityIndicatorProps {
  status: AgentRunStatus
  label?: string
  accessibleLabel?: string
  indicator?: "spinner" | "orb"
  className?: string
}

export function AgentActivityIndicator({
  status,
  label,
  accessibleLabel,
  indicator = "spinner",
  className,
}: AgentActivityIndicatorProps) {
  const { locale } = useLimoLocale()
  const copy = executionCopy[locale]
  return (
    <span
      className={clsx("limo-agent-activity", className)}
      role="status"
      aria-label={accessibleLabel ?? copy.activity}
    >
      {status === "running" ? (
        indicator === "orb" ? (
          <ThinkingOrb state="working" size={14} decorative />
        ) : (
          <Spinner size={13} aria-hidden />
        )
      ) : (
        <ExecutionBadge status={status} />
      )}
      {status === "running" && <span className="limo-visually-hidden">{copy.running}</span>}
      {label && (
        <Text size="sm" as="span">
          {label}
        </Text>
      )}
    </span>
  )
}

export interface InspectedToolCall {
  id: string
  name: string
  status: AgentRunStatus
  input?: string
  output?: string
  error?: string
  durationMs?: number
}

export interface ToolCallInspectorProps {
  calls: readonly InspectedToolCall[]
  value?: string
  onSelectionChange?: (id: string) => void
  label?: string
  className?: string
}

export function ToolCallInspector({
  calls,
  value,
  onSelectionChange,
  label,
  className,
}: ToolCallInspectorProps) {
  const { locale } = useLimoLocale()
  const copy = executionCopy[locale]
  const [local, setLocal] = useState<string>()
  const selected = calls.find(({ id }) => id === (value ?? local)) ?? calls[0]
  if (!selected)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text size="sm" tone="muted" className={className}>
          {copy.noTools}
        </Text>
      </AdaptiveHeight>
    )
  const inspector = (
    <section aria-label={label ?? copy.toolCalls} className={clsx("limo-tool-inspector", className)}>
      <ul>
        {calls.map((call) => (
          <li key={call.id}>
            <Button
              size="sm"
              variant={call.id === selected.id ? "secondary" : "ghost"}
              aria-pressed={call.id === selected.id}
              aria-label={`${call.name} ${copy[call.status]}`}
              onClick={() => {
                if (value === undefined) setLocal(call.id)
                onSelectionChange?.(call.id)
              }}
            >
              {call.name}
              <ExecutionBadge status={call.status} />
            </Button>
          </li>
        ))}
      </ul>
      <div className="limo-tool-inspector-details">
        <Heading level={3} size="sm">
          {selected.name}
        </Heading>
        {selected.durationMs !== undefined &&
          Number.isFinite(selected.durationMs) &&
          selected.durationMs >= 0 && (
            <Text size="xs" tone="muted">
              {selected.durationMs}
              {locale === "zh-CN" ? " 毫秒" : " ms"}
            </Text>
          )}
        <Text size="sm" weight="semibold">
          {copy.input}
        </Text>
        {selected.input != null ? (
          <pre tabIndex={0} aria-label={copy.toolInput}>
            {selected.input}
          </pre>
        ) : (
          <Text size="sm" tone="muted">
            {copy.noInput}
          </Text>
        )}
        <Text size="sm" weight="semibold">
          {copy.output}
        </Text>
        {selected.output != null ? (
          <pre tabIndex={0} aria-label={copy.toolOutput}>
            {selected.output}
          </pre>
        ) : (
          <Text size="sm" tone="muted">
            {copy.noOutput}
          </Text>
        )}
        {selected.error && (
          <Text size="sm" tone="danger" role="alert">
            {selected.error}
          </Text>
        )}
      </div>
    </section>
  )
  return <AdaptiveHeight className="limo-execution-size">{inspector}</AdaptiveHeight>
}

export type HandoffDecision = "accept" | "decline"
export type HandoffStatus = "pending" | "accepted" | "declined"

export interface AgentHandoffProps {
  from: string
  to: string
  title: string
  details?: ReactNode
  status: HandoffStatus
  onDecide?: (decision: HandoffDecision) => void
  busy?: boolean
  className?: string
}

const handoffStates = {
  pending: { title: "Pending", tone: "warning" },
  accepted: { title: "Accepted", tone: "success" },
  declined: { title: "Declined", tone: "neutral" },
} as const

export function AgentHandoffCard({
  from,
  to,
  title,
  details,
  status,
  onDecide,
  busy,
  className,
}: AgentHandoffProps) {
  const { locale } = useLimoLocale()
  const copy = executionCopy[locale]
  const state = handoffStates[status]
  const card = (
    <section aria-label={copy.handoff} className={clsx("limo-agent-handoff", className)}>
      <div className="limo-agent-handoff-route">
        <Text size="sm" weight="semibold">
          {from}
        </Text>
        <ArrowRight aria-label={copy.to} size={16} />
        <Text size="sm" weight="semibold">
          {to}
        </Text>
        <Badge tone={state.tone}>{copy[status]}</Badge>
      </div>
      <Heading level={3} size="sm">
        {title}
      </Heading>
      {details != null && (
        <Text size="sm" tone="muted">
          {details}
        </Text>
      )}
      {status === "pending" && onDecide && (
        <div className="limo-execution-actions">
          <Button size="sm" disabled={busy} onClick={() => onDecide("accept")}>
            {copy.acceptHandoff}
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onDecide("decline")}>
            {copy.decline}
          </Button>
        </div>
      )}
    </section>
  )
  return <AdaptiveHeight className="limo-execution-size">{card}</AdaptiveHeight>
}

export interface BackgroundTask {
  id: string
  title: string
  status: AgentRunStatus
  details?: ReactNode
  progress?: number
}

export interface BackgroundTaskQueueProps {
  tasks: readonly BackgroundTask[]
  onRetry?: (id: string) => void
  onCancel?: (id: string) => void
  pendingId?: string
  label?: string
  activity?: ActivityMotion
  className?: string
}

function cancellable(status: AgentRunStatus) {
  return status === "queued" || status === "running" || status === "waiting"
}

export function BackgroundTaskQueue({
  tasks,
  onRetry,
  onCancel,
  pendingId,
  label,
  activity = false,
  className,
}: BackgroundTaskQueueProps) {
  const { locale } = useLimoLocale()
  const copy = executionCopy[locale]
  const [activeOnly, setActiveOnly] = useState(false)
  const shown = activeOnly ? tasks.filter(({ status }) => cancellable(status)) : tasks
  const queue = (
    <section
      aria-label={label ?? copy.backgroundTasks}
      className={clsx("limo-background-task-queue", className)}
    >
      <div role="group" aria-label={copy.filterTasks} className="limo-execution-actions">
        <Button
          size="sm"
          aria-pressed={!activeOnly}
          variant={activeOnly ? "ghost" : "secondary"}
          onClick={() => setActiveOnly(false)}
        >
          {copy.all}
        </Button>
        <Button
          size="sm"
          aria-pressed={activeOnly}
          variant={activeOnly ? "secondary" : "ghost"}
          onClick={() => setActiveOnly(true)}
        >
          {copy.active}
        </Button>
      </div>
      {shown.length ? (
        <ul>
          {shown.map((task) => {
            const busy = pendingId === task.id
            const progress =
              typeof task.progress === "number" && Number.isFinite(task.progress)
                ? Math.min(100, Math.max(0, task.progress))
                : undefined
            const body = (
              <>
                <div className="limo-execution-row">
                  <Text size="sm" weight="semibold">
                    {task.title}
                  </Text>
                  <ExecutionBadge status={task.status} />
                </div>
                {task.details != null && (
                  <Text size="sm" tone="muted">
                    {task.details}
                  </Text>
                )}
                {progress !== undefined && (
                  <Progress
                    value={progress}
                    aria-label={locale === "zh-CN" ? `${task.title} 进度` : `${task.title} progress`}
                  />
                )}
                {task.status === "failed" && onRetry && (
                  <div>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busy}
                      aria-label={`${copy.retry} ${task.title}`}
                      onClick={() => onRetry(task.id)}
                    >
                      {copy.retry}
                    </Button>
                  </div>
                )}
                {cancellable(task.status) && onCancel && (
                  <div>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busy}
                      aria-label={`${copy.cancel} ${task.title}`}
                      onClick={() => onCancel(task.id)}
                    >
                      {copy.cancel}
                    </Button>
                  </div>
                )}
              </>
            )
            const live = Boolean(activity) && task.status === "running"
            return (
              <li key={task.id} data-activity={live ? activity : undefined}>
                {live ? (
                  <ActivityFrame activity={activity} active>
                    <div className="limo-background-task-card">{body}</div>
                  </ActivityFrame>
                ) : (
                  body
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <Text size="sm" tone="muted" role="status">
          {activeOnly ? copy.noActive : copy.noTasks}
        </Text>
      )}
    </section>
  )
  return <AdaptiveHeight className="limo-execution-size">{queue}</AdaptiveHeight>
}
