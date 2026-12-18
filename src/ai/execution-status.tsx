"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { ArrowRight } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Badge, Progress, Spinner, type Tone } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"

export type AgentRunStatus =
  "idle" | "queued" | "running" | "waiting" | "completed" | "failed" | "cancelled"

const statusPresentation: Record<AgentRunStatus, { title: string; tone: Tone }> = {
  idle: { title: "Idle", tone: "neutral" },
  queued: { title: "Queued", tone: "neutral" },
  running: { title: "Running", tone: "accent" },
  waiting: { title: "Waiting", tone: "warning" },
  completed: { title: "Completed", tone: "success" },
  failed: { title: "Failed", tone: "danger" },
  cancelled: { title: "Cancelled", tone: "neutral" },
}

export function ExecutionBadge({ status }: { status: AgentRunStatus }) {
  const { title, tone } = statusPresentation[status]
  return <Badge tone={tone}>{title}</Badge>
}

export interface AgentActivityIndicatorProps {
  status: AgentRunStatus
  label?: string
  accessibleLabel?: string
  className?: string
}

export function AgentActivityIndicator({
  status,
  label,
  accessibleLabel = "Agent activity",
  className,
}: AgentActivityIndicatorProps) {
  return (
    <span className={clsx("limo-agent-activity", className)} role="status" aria-label={accessibleLabel}>
      {status === "running" ? <Spinner size={13} aria-hidden /> : <ExecutionBadge status={status} />}
      {status === "running" && <span className="limo-visually-hidden">Running</span>}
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
  label = "Tool calls",
  className,
}: ToolCallInspectorProps) {
  const [local, setLocal] = useState<string>()
  const selected = calls.find(({ id }) => id === (value ?? local)) ?? calls[0]
  if (!selected)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text size="sm" tone="muted" className={className}>
          No tool calls
        </Text>
      </AdaptiveHeight>
    )
  const inspector = (
    <section aria-label={label} className={clsx("limo-tool-inspector", className)}>
      <ul>
        {calls.map((call) => (
          <li key={call.id}>
            <Button
              size="sm"
              variant={call.id === selected.id ? "secondary" : "ghost"}
              aria-pressed={call.id === selected.id}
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
              {selected.durationMs} ms
            </Text>
          )}
        <Text size="sm" weight="semibold">
          Input
        </Text>
        {selected.input != null ? (
          <pre tabIndex={0} aria-label="Tool input">
            {selected.input}
          </pre>
        ) : (
          <Text size="sm" tone="muted">
            No input
          </Text>
        )}
        <Text size="sm" weight="semibold">
          Output
        </Text>
        {selected.output != null ? (
          <pre tabIndex={0} aria-label="Tool output">
            {selected.output}
          </pre>
        ) : (
          <Text size="sm" tone="muted">
            No output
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
  const state = handoffStates[status]
  const card = (
    <section aria-label="Agent handoff" className={clsx("limo-agent-handoff", className)}>
      <div className="limo-agent-handoff-route">
        <Text size="sm" weight="semibold">
          {from}
        </Text>
        <ArrowRight aria-label="to" size={16} />
        <Text size="sm" weight="semibold">
          {to}
        </Text>
        <Badge tone={state.tone}>{state.title}</Badge>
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
            Accept handoff
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onDecide("decline")}>
            Decline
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
  label = "Background tasks",
  className,
}: BackgroundTaskQueueProps) {
  const [activeOnly, setActiveOnly] = useState(false)
  const shown = activeOnly ? tasks.filter(({ status }) => cancellable(status)) : tasks
  const queue = (
    <section aria-label={label} className={clsx("limo-background-task-queue", className)}>
      <div role="group" aria-label="Filter tasks" className="limo-execution-actions">
        <Button
          size="sm"
          aria-pressed={!activeOnly}
          variant={activeOnly ? "ghost" : "secondary"}
          onClick={() => setActiveOnly(false)}
        >
          All
        </Button>
        <Button
          size="sm"
          aria-pressed={activeOnly}
          variant={activeOnly ? "secondary" : "ghost"}
          onClick={() => setActiveOnly(true)}
        >
          Active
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
            return (
              <li key={task.id}>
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
                  <Progress value={progress} aria-label={`${task.title} progress`} />
                )}
                {task.status === "failed" && onRetry && (
                  <div>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busy}
                      aria-label={`Retry ${task.title}`}
                      onClick={() => onRetry(task.id)}
                    >
                      Retry
                    </Button>
                  </div>
                )}
                {cancellable(task.status) && onCancel && (
                  <div>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busy}
                      aria-label={`Cancel ${task.title}`}
                      onClick={() => onCancel(task.id)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <Text size="sm" tone="muted" role="status">
          {activeOnly ? "No active tasks" : "No tasks"}
        </Text>
      )}
    </section>
  )
  return <AdaptiveHeight className="limo-execution-size">{queue}</AdaptiveHeight>
}
