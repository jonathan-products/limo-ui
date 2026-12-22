"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { ReorderList } from "../ReorderList.js"
import { clsx } from "clsx"
import { ArrowDown, ArrowUp } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input, Textarea } from "../controls/fields.js"
import { Heading, Text } from "../foundations/layout.js"
import { ClarificationBatch, type ClarificationBatchProps } from "./clarification-batch.js"
export type {
  ClarificationBatchAnswer,
  ClarificationBatchAnswers,
  ClarificationBatchProps,
  ClarificationQuestion,
} from "./clarification-batch.js"

export interface PlanEditorStep {
  id: string
  title: string
  details?: ReactNode
  locked?: boolean
}

export interface AgentPlanEditorProps {
  steps: readonly PlanEditorStep[]
  onEdit: (id: string, title: string) => void
  onMove?: (id: string, position: number) => void
  onRemove?: (id: string) => void
  onAdd?: (title: string) => void
  disabled?: boolean
  className?: string
}

export function AgentPlanEditor({
  steps,
  onEdit,
  onMove,
  onRemove,
  onAdd,
  disabled,
  className,
}: AgentPlanEditorProps) {
  const [editing, setEditing] = useState<{ id: string; value: string }>()
  const [newTitle, setNewTitle] = useState("")
  const [focusId, setFocusId] = useState<string>()
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const editLabel = useId()
  const addLabel = useId()
  const limit = 150

  useLayoutEffect(() => {
    if (!focusId) return
    buttons.current.get(focusId)?.focus()
    setFocusId(undefined)
  }, [focusId])

  function close(id: string) {
    setEditing(undefined)
    setFocusId(id)
  }

  const editor = (
    <section aria-label="Agent plan" className={clsx("limo-agent-plan-editor", className)}>
      {!steps.length && (
        <Text size="sm" tone="muted">
          No plan steps
        </Text>
      )}
      <ReorderList items={steps} motion={Boolean(onMove && !disabled)}>
        {steps.map((step, index) => {
          const canEdit = !step.locked && !disabled
          const before = index > 0 && !steps[index - 1].locked
          const after = index < steps.length - 1 && !steps[index + 1].locked
          return (
            <li key={step.id}>
              <div>
                {editing?.id === step.id && canEdit ? (
                  <form
                    className="limo-execution-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const title = editing.value.trim()
                      if (!title || title.length > limit) return
                      close(step.id)
                      if (title !== step.title) onEdit(step.id, title)
                    }}
                  >
                    <label htmlFor={editLabel}>Step title</label>
                    <Input
                      id={editLabel}
                      autoFocus
                      value={editing.value}
                      maxLength={limit}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") close(step.id)
                      }}
                      onChange={(event) => setEditing({ id: step.id, value: event.currentTarget.value })}
                    />
                    <div className="limo-execution-actions">
                      <Button size="sm" type="submit" disabled={!editing.value.trim()}>
                        Save step
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => close(step.id)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <Text size="sm" weight="semibold">
                      {step.title}
                    </Text>
                    {step.details != null && (
                      <Text size="sm" tone="muted">
                        {step.details}
                      </Text>
                    )}
                    {step.locked && (
                      <Text size="xs" tone="muted">
                        Locked
                      </Text>
                    )}
                  </>
                )}
              </div>
              {editing?.id !== step.id && (
                <div className="limo-execution-actions">
                  <Button
                    ref={(element) => {
                      if (element) buttons.current.set(step.id, element)
                      else buttons.current.delete(step.id)
                    }}
                    size="sm"
                    variant="secondary"
                    disabled={!canEdit}
                    aria-label={`Edit ${step.title}`}
                    onClick={() => setEditing({ id: step.id, value: step.title })}
                  >
                    Edit
                  </Button>
                  {onMove && (
                    <>
                      <Button
                        size="sm"
                        iconOnly
                        variant="ghost"
                        disabled={!canEdit}
                        aria-disabled={!canEdit || !before}
                        aria-label={`Move ${step.title} up`}
                        onClick={() => {
                          if (canEdit && before) onMove(step.id, index - 1)
                        }}
                      >
                        <ArrowUp size={16} aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        iconOnly
                        variant="ghost"
                        disabled={!canEdit}
                        aria-disabled={!canEdit || !after}
                        aria-label={`Move ${step.title} down`}
                        onClick={() => {
                          if (canEdit && after) onMove(step.id, index + 1)
                        }}
                      >
                        <ArrowDown size={16} aria-hidden />
                      </Button>
                    </>
                  )}
                  {onRemove && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!canEdit}
                      aria-label={`Remove ${step.title}`}
                      onClick={() => onRemove(step.id)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ReorderList>
      {onAdd && (
        <form
          className="limo-execution-form"
          onSubmit={(event) => {
            event.preventDefault()
            const title = newTitle.trim()
            if (!title || title.length > limit || disabled) return
            onAdd(title)
            setNewTitle("")
          }}
        >
          <label htmlFor={addLabel}>New step</label>
          <Input
            id={addLabel}
            disabled={disabled}
            value={newTitle}
            maxLength={limit}
            onChange={(event) => setNewTitle(event.currentTarget.value)}
          />
          <div>
            <Button type="submit" size="sm" disabled={disabled || !newTitle.trim()}>
              Add step
            </Button>
          </div>
        </form>
      )}
    </section>
  )
  return <AdaptiveHeight className="limo-execution-size">{editor}</AdaptiveHeight>
}

export interface ClarificationOption {
  id: string
  label: string
  disabled?: boolean
}

export interface ClarificationAnswer {
  optionId?: string
  note?: string
}

export interface ClarificationRequestProps {
  question: string
  description?: ReactNode
  options?: readonly ClarificationOption[]
  allowNote?: boolean
  onAnswer: (answer: ClarificationAnswer) => void
  busy?: boolean
  answered?: boolean
  error?: string
  className?: string
}

function isClarificationBatch(
  props: ClarificationRequestProps | ClarificationBatchProps,
): props is ClarificationBatchProps {
  return "questions" in props && Array.isArray(props.questions)
}

export function ClarificationRequest(props: ClarificationRequestProps | ClarificationBatchProps) {
  return (
    <AdaptiveHeight className="limo-execution-size">
      {isClarificationBatch(props) ? (
        <ClarificationBatch {...props} />
      ) : (
        <ClarificationForm key={props.question} {...props} />
      )}
    </AdaptiveHeight>
  )
}

function ClarificationForm({
  question,
  description,
  options = [],
  allowNote = options.length === 0,
  onAnswer,
  busy,
  answered,
  error,
  className,
}: ClarificationRequestProps) {
  const [choice, setChoice] = useState<string>()
  const [note, setNote] = useState("")
  const questionId = useId()
  const noteId = useId()
  const validChoice = options.find(({ id, disabled }) => id === choice && !disabled)
  const trimmed = allowNote ? note.trim() : ""
  const ready = (options.length ? !!validChoice : !!trimmed) && note.length <= 2000
  return (
    <form
      className={clsx("limo-execution-form", "limo-clarification-request", className)}
      aria-labelledby={questionId}
      onSubmit={(event) => {
        event.preventDefault()
        if (ready && !busy && !answered) onAnswer({ optionId: validChoice?.id, note: trimmed || undefined })
      }}
    >
      <Heading level={3} size="sm" id={questionId}>
        {question}
      </Heading>
      {description != null && (
        <Text size="sm" tone="muted">
          {description}
        </Text>
      )}
      {options.length > 0 && (
        <fieldset disabled={busy || answered} aria-label="Answer options">
          {options.map((item) => (
            <label key={item.id}>
              <input
                type="radio"
                name={questionId}
                checked={choice === item.id}
                disabled={item.disabled}
                onChange={() => setChoice(item.id)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {allowNote && (
        <>
          <label htmlFor={noteId}>{options.length ? "Additional note (optional)" : "Answer"}</label>
          <Textarea
            id={noteId}
            value={note}
            rows={3}
            maxLength={2000}
            disabled={busy || answered}
            onChange={(event) => setNote(event.currentTarget.value)}
          />
        </>
      )}
      {error && (
        <Text size="sm" tone="danger" role="alert">
          {error}
        </Text>
      )}
      {answered ? (
        <Text size="sm" role="status">
          Answered
        </Text>
      ) : (
        <div>
          <Button type="submit" size="sm" loading={busy} disabled={!ready}>
            Submit answer
          </Button>
        </div>
      )}
    </form>
  )
}

export type SteeringTiming = "now" | "checkpoint"

export interface SteeringRequest {
  direction: string
  timing: SteeringTiming
}

export interface AgentSteeringProps {
  onSubmit: (request: SteeringRequest) => void
  busy?: boolean
  allowImmediate?: boolean
  lastDirection?: string
  error?: string
  className?: string
}

export function AgentSteering({
  onSubmit,
  busy,
  allowImmediate = true,
  lastDirection,
  error,
  className,
}: AgentSteeringProps) {
  const [text, setText] = useState("")
  const [timing, setTiming] = useState<SteeringTiming>("checkpoint")
  const textId = useId()
  const selectId = useId()
  const ready = text.trim().length > 0 && text.length <= 2000

  const form = (
    <form
      aria-label="Agent steering"
      className={clsx("limo-execution-form", className)}
      onSubmit={(event) => {
        event.preventDefault()
        if (!ready || busy) return
        onSubmit({ direction: text.trim(), timing: allowImmediate ? timing : "checkpoint" })
        setText("")
      }}
    >
      <label htmlFor={textId}>Direction</label>
      <Textarea
        id={textId}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        disabled={busy}
        rows={3}
        maxLength={2000}
      />
      <label htmlFor={selectId}>Apply</label>
      <select
        id={selectId}
        className="limo-execution-select"
        disabled={busy || !allowImmediate}
        value={allowImmediate ? timing : "checkpoint"}
        onChange={(event) => setTiming(event.currentTarget.value === "now" ? "now" : "checkpoint")}
      >
        <option value="checkpoint">At next checkpoint</option>
        {allowImmediate && <option value="now">Immediately</option>}
      </select>
      {error && (
        <Text size="sm" tone="danger" role="alert">
          {error}
        </Text>
      )}
      <div>
        <Button type="submit" loading={busy} disabled={!ready}>
          Send direction
        </Button>
      </div>
      {lastDirection && (
        <Text size="sm" tone="muted" role="status">
          Last direction: {lastDirection}
        </Text>
      )}
    </form>
  )
  return <AdaptiveHeight className="limo-execution-size">{form}</AdaptiveHeight>
}
