"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { ReorderList } from "../ReorderList.js"
import { useRowSelection } from "../useRowSelection.js"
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

const en = {
  plan: "Agent plan",
  noSteps: "No plan steps",
  stepTitle: "Step title",
  saveStep: "Save step",
  cancel: "Cancel",
  locked: "Locked",
  edit: "Edit",
  remove: "Remove",
  newStep: "New step",
  addStep: "Add step",
  answerOptions: "Answer options",
  note: "Additional note (optional)",
  answer: "Answer",
  answered: "Answered",
  submit: "Submit answer",
  steering: "Agent steering",
  direction: "Direction",
  apply: "Apply",
  checkpoint: "At next checkpoint",
  immediately: "Immediately",
  sendDirection: "Send direction",
  lastDirection: "Last direction:",
}
const messages = {
  en,
  "zh-CN": {
    plan: "智能体计划",
    noSteps: "暂无计划步骤",
    stepTitle: "步骤标题",
    saveStep: "保存步骤",
    cancel: "取消",
    locked: "已锁定",
    edit: "编辑",
    remove: "移除",
    newStep: "新建步骤",
    addStep: "添加步骤",
    answerOptions: "回答选项",
    note: "补充说明（选填）",
    answer: "回答",
    answered: "已回答",
    submit: "提交回答",
    steering: "智能体引导",
    direction: "指示",
    apply: "应用时机",
    checkpoint: "在下一检查点",
    immediately: "立即",
    sendDirection: "发送指示",
    lastDirection: "上次指示：",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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
  const { locale } = useLimoLocale()
  const m = messages[locale]
  const [editing, setEditing] = useState<{ id: string; value: string; original: string }>()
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
    <section aria-label={m.plan} className={clsx("limo-agent-plan-editor", className)}>
      {!steps.length && (
        <Text size="sm" tone="muted">
          {m.noSteps}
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
                      if (
                        title !== step.title &&
                        (editing.value !== editing.original || step.title === editing.original)
                      )
                        onEdit(step.id, title)
                    }}
                  >
                    <label htmlFor={editLabel}>{m.stepTitle}</label>
                    <Input
                      id={editLabel}
                      autoFocus
                      value={editing.value}
                      maxLength={limit}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") close(step.id)
                      }}
                      onChange={(event) => setEditing({ ...editing, value: event.currentTarget.value })}
                    />
                    <div className="limo-execution-actions">
                      <Button size="sm" type="submit" disabled={!editing.value.trim()}>
                        {m.saveStep}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => close(step.id)}>
                        {m.cancel}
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
                        {m.locked}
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
                    aria-label={locale === "zh-CN" ? `编辑 ${step.title}` : `Edit ${step.title}`}
                    onClick={() => setEditing({ id: step.id, value: step.title, original: step.title })}
                  >
                    {m.edit}
                  </Button>
                  {onMove && (
                    <>
                      <Button
                        size="sm"
                        iconOnly
                        variant="ghost"
                        disabled={!canEdit}
                        aria-disabled={!canEdit || !before}
                        aria-label={locale === "zh-CN" ? `向上移动 ${step.title}` : `Move ${step.title} up`}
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
                        aria-label={
                          locale === "zh-CN" ? `向下移动 ${step.title}` : `Move ${step.title} down`
                        }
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
                      aria-label={locale === "zh-CN" ? `移除 ${step.title}` : `Remove ${step.title}`}
                      onClick={() => onRemove(step.id)}
                    >
                      {m.remove}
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
          <label htmlFor={addLabel}>{m.newStep}</label>
          <Input
            id={addLabel}
            disabled={disabled}
            value={newTitle}
            maxLength={limit}
            onChange={(event) => setNewTitle(event.currentTarget.value)}
          />
          <div>
            <Button type="submit" size="sm" disabled={disabled || !newTitle.trim()}>
              {m.addStep}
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
  /** Optional image URL for single-question cards. The label remains the accessible name. */
  image?: string
  disabled?: boolean
}

export interface ClarificationAnswer {
  optionId?: string
  note?: string
}

export interface ClarificationRequestProps {
  question: string
  /** Localized presentation of a stable question. Changing question resets the draft. */
  displayQuestion?: ReactNode
  /** Initially selected, enabled option ID. New defaults apply to new questions. */
  defaultOptionId?: string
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
  displayQuestion,
  defaultOptionId,
  description,
  options = [],
  allowNote = options.length === 0,
  onAnswer,
  busy,
  answered,
  error,
  className,
}: ClarificationRequestProps) {
  const { locale } = useLimoLocale()
  const m = messages[locale]
  const [choice, setChoice] = useState(
    () => options.find(({ id, disabled }) => id === defaultOptionId && !disabled)?.id,
  )
  const swatches = options.some((option) => option.image)
  const list = useRef<HTMLFieldSetElement>(null)
  useRowSelection(list, "label[data-selected]", choice, options, "item")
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
        {displayQuestion ?? question}
      </Heading>
      {description != null && (
        <Text size="sm" tone="muted">
          {description}
        </Text>
      )}
      {options.length > 0 && (
        <fieldset
          ref={list}
          className={swatches ? "limo-clarification-swatches" : undefined}
          disabled={busy || answered}
          aria-label={m.answerOptions}
        >
          {options.map((item) => (
            <label
              key={item.id}
              className={swatches ? "limo-selectable-card" : undefined}
              data-selected={(swatches && choice === item.id) || undefined}
            >
              {item.image && <img src={item.image} alt="" draggable={false} />}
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
          <label htmlFor={noteId}>{options.length ? m.note : m.answer}</label>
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
          {m.answered}
        </Text>
      ) : (
        <div>
          <Button type="submit" size="sm" loading={busy} disabled={!ready}>
            {m.submit}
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
  const [text, setText] = useState("")
  const [timing, setTiming] = useState<SteeringTiming>("checkpoint")
  const textId = useId()
  const selectId = useId()
  const ready = text.trim().length > 0 && text.length <= 2000

  const form = (
    <form
      aria-label={m.steering}
      className={clsx("limo-execution-form", className)}
      onSubmit={(event) => {
        event.preventDefault()
        if (!ready || busy) return
        onSubmit({ direction: text.trim(), timing: allowImmediate ? timing : "checkpoint" })
        setText("")
      }}
    >
      <label htmlFor={textId}>{m.direction}</label>
      <Textarea
        id={textId}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        disabled={busy}
        rows={3}
        maxLength={2000}
      />
      <label htmlFor={selectId}>{m.apply}</label>
      <select
        id={selectId}
        className="limo-execution-select"
        disabled={busy || !allowImmediate}
        value={allowImmediate ? timing : "checkpoint"}
        onChange={(event) => setTiming(event.currentTarget.value === "now" ? "now" : "checkpoint")}
      >
        <option value="checkpoint">{m.checkpoint}</option>
        {allowImmediate && <option value="now">{m.immediately}</option>}
      </select>
      {error && (
        <Text size="sm" tone="danger" role="alert">
          {error}
        </Text>
      )}
      <div>
        <Button type="submit" loading={busy} disabled={!ready}>
          {m.sendDirection}
        </Button>
      </div>
      {lastDirection && (
        <Text size="sm" tone="muted" role="status">
          {m.lastDirection} {lastDirection}
        </Text>
      )}
    </form>
  )
  return <AdaptiveHeight className="limo-execution-size">{form}</AdaptiveHeight>
}
