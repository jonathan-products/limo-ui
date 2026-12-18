"use client"

import { useId, useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, ThumbsDown, ThumbsUp } from "lucide-react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRowSelection } from "../useRowSelection.js"
import { Button } from "../controls/actions.js"
import { Field, Textarea } from "../controls/fields.js"
import { CopyButton } from "../foundations/content.js"
import { SearchField } from "../foundations/inputs.js"
import { PromptSuggestions } from "./prompts.js"

export * from "./conversation-markdown.js"
export * from "./conversation-selection.js"

export interface ConversationSummary {
  id: string
  title: string
  detail?: string
}

export interface ConversationHistoryProps {
  items: readonly ConversationSummary[]
  currentId?: string
  onSelect: (id: string) => void
  label?: string
}

export function ConversationHistory({
  items,
  currentId,
  onSelect,
  label = "Conversation history",
}: ConversationHistoryProps) {
  const [query, setQuery] = useState("")
  const normalized = query.trim().toLowerCase()
  const visible = items.filter((item) =>
    [item.title, item.detail].some((text) => text?.toLowerCase().includes(normalized)),
  )
  const history = useRef<HTMLUListElement>(null)
  useRowSelection(history, "li:has([aria-current=true])", currentId, visible)
  return (
    <nav className="limo-prompt-stack" aria-label={label}>
      <Field label="Search conversations">
        <SearchField value={query} onValueChange={setQuery} />
      </Field>
      <AdaptiveHeight className="limo-history-results">
        {visible.length > 0 ? (
          <ul ref={history} className="limo-prompt-list limo-conversation-history">
            {visible.map((item) => (
              <li key={item.id}>
                <Button
                  aria-current={item.id === currentId || undefined}
                  variant={item.id === currentId ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => onSelect(item.id)}
                >
                  {item.title}
                </Button>
                {item.detail && <span>{item.detail}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <div role="status">{normalized ? "No matching conversations." : "No conversations yet."}</div>
        )}
      </AdaptiveHeight>
    </nav>
  )
}

export interface MessageActionsProps {
  copyText?: string
  copy?: (text: string) => Promise<void>
  onEdit?: () => void
  onRetry?: () => void
  disabled?: boolean
}

export function MessageActions({ copyText, copy, onEdit, onRetry, disabled }: MessageActionsProps) {
  if (copyText === undefined && !onEdit && !onRetry) return null
  return (
    <div className="limo-prompt-actions" role="group" aria-label="Message actions">
      {copyText !== undefined && <CopyButton size="sm" text={copyText} copy={copy} disabled={disabled} />}
      {onEdit && (
        <Button variant="ghost" size="sm" onClick={onEdit} disabled={disabled}>
          Edit
        </Button>
      )}
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} disabled={disabled}>
          Retry
        </Button>
      )}
    </div>
  )
}

export interface MessageBranch {
  id: string
  content: ReactNode
}

export interface MessageBranchesProps {
  branches: readonly MessageBranch[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export function MessageBranches({ branches, value, defaultValue, onValueChange }: MessageBranchesProps) {
  const [local, setLocal] = useState(defaultValue)
  const index = Math.max(
    0,
    branches.findIndex((branch) => branch.id === (value ?? local)),
  )
  const branch = branches[index]
  if (!branch) return null

  function navigate(next: number) {
    const target = branches[next]
    if (!target) return
    if (value === undefined) setLocal(target.id)
    onValueChange?.(target.id)
  }

  return (
    <div className="limo-prompt-stack">
      <AdaptiveHeight className="limo-branch-panel">
        <div className="limo-branch-content" key={branch.id}>
          {branch.content}
        </div>
      </AdaptiveHeight>
      <div className="limo-prompt-actions limo-message-branches" role="group" aria-label="Message branch">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label="Previous branch"
          disabled={index === 0}
          onClick={() => navigate(index - 1)}
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </Button>
        <span role="status">
          {index + 1} of {branches.length}
        </span>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label="Next branch"
          disabled={index === branches.length - 1}
          onClick={() => navigate(index + 1)}
        >
          <ChevronRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

export interface FollowUpQuestion {
  id: string
  question: string
  disabled?: boolean
}

export interface FollowUpQuestionsProps {
  questions: readonly FollowUpQuestion[]
  onAsk: (question: string, id: string) => void
}

export function FollowUpQuestions({ questions, onAsk }: FollowUpQuestionsProps) {
  return (
    <PromptSuggestions
      label="Follow-up questions"
      suggestions={questions.map(({ question, ...item }) => ({
        ...item,
        prompt: question,
        label: question,
      }))}
      onSelect={onAsk}
    />
  )
}

export type ResponseRating = "positive" | "negative" | null
export interface ResponseFeedbackProps {
  value?: ResponseRating
  onValueChange?: (rating: ResponseRating) => void
  onDetailSubmit?: (comment: string) => void
}

export function ResponseFeedback({ value, onValueChange, onDetailSubmit }: ResponseFeedbackProps) {
  const [local, setLocal] = useState<ResponseRating>(null)
  const [comment, setComment] = useState("")
  const [sent, setSent] = useState(false)
  const negative = useRef<HTMLButtonElement>(null)
  const rating = value === undefined ? local : value
  function choose(next: ResponseRating) {
    const selected = rating === next ? null : next
    if (value === undefined) setLocal(selected)
    setSent(false)
    onValueChange?.(selected)
  }

  return (
    <div className="limo-prompt-stack limo-response-feedback" aria-label="Response feedback" role="group">
      <div className="limo-prompt-actions">
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={rating === "positive"}
          onClick={() => choose("positive")}
        >
          <ThumbsUp size={15} aria-hidden="true" /> Helpful
        </Button>
        <Button
          size="sm"
          variant="ghost"
          ref={negative}
          aria-pressed={rating === "negative"}
          onClick={() => choose("negative")}
        >
          <ThumbsDown size={15} aria-hidden="true" /> Not helpful
        </Button>
      </div>
      <AdaptiveHeight className="limo-feedback-detail" contentClassName="limo-prompt-stack">
        {rating === "negative" && onDetailSubmit && !sent && (
          <>
            <Field label="What could be better?">
              <Textarea rows={2} value={comment} onValueChange={setComment} maxLength={1000} />
            </Field>
            <Button
              size="sm"
              disabled={!comment.trim()}
              onClick={(event) => {
                if (event.currentTarget.ownerDocument.activeElement === event.currentTarget) {
                  negative.current?.focus({ preventScroll: true })
                }
                onDetailSubmit(comment.trim())
                setComment("")
                setSent(true)
              }}
            >
              Send feedback
            </Button>
          </>
        )}
        {sent && rating === "negative" && <div role="status">Feedback sent.</div>}
      </AdaptiveHeight>
    </div>
  )
}

export interface ResponseVariant {
  id: string
  label: string
  content: ReactNode
}

export interface ResponseComparisonProps {
  variants: readonly ResponseVariant[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export function ResponseComparison({
  variants,
  value,
  defaultValue,
  onValueChange,
}: ResponseComparisonProps) {
  const id = useId()
  const [local, setLocal] = useState(defaultValue)
  const comparison = (
    <fieldset className="limo-comparison">
      <legend>Compare responses</legend>
      {variants.map((variant, index) => {
        const labelId = id + "-" + index
        return (
          <section key={variant.id} className="limo-response-variant" aria-labelledby={labelId}>
            <label id={labelId}>
              <input
                type="radio"
                name={id}
                checked={variant.id === (value ?? local)}
                onChange={() => {
                  if (value === undefined) setLocal(variant.id)
                  onValueChange?.(variant.id)
                }}
              />
              {variant.label}
            </label>
            <div>{variant.content}</div>
          </section>
        )
      })}
      {!variants.length && <div role="status">No responses to compare.</div>}
    </fieldset>
  )
  return <AdaptiveHeight>{comparison}</AdaptiveHeight>
}

export interface CollaborationEvent {
  id: string
  author: string
  recipient?: string
  kind?: string
  content: ReactNode
  time?: string
  dateTime?: string
}

export interface CollaborationStreamProps {
  events: readonly CollaborationEvent[]
  label?: string
}

export function CollaborationStream({
  events,
  label = "Collaboration activity",
}: CollaborationStreamProps) {
  return (
    <div role="log" aria-label={label} aria-relevant="additions text" className="limo-prompt-stack">
      <AdaptiveHeight className="limo-collaboration-stream">
        {events.length ? (
          <ol className="limo-prompt-list limo-collaboration-list">
            {events.map((event) => (
              <li key={event.id}>
                <div className="limo-collaboration-meta">
                  <strong>{event.author}</strong>
                  {event.recipient && <span>to {event.recipient}</span>}
                  {event.kind && <span>{event.kind}</span>}
                  {event.time && <time dateTime={event.dateTime}>{event.time}</time>}
                </div>
                <div>{event.content}</div>
              </li>
            ))}
          </ol>
        ) : (
          <div>No activity yet.</div>
        )}
      </AdaptiveHeight>
    </div>
  )
}
