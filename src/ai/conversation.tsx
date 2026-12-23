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
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  conversationHistory: "Conversation history",
  searchConversations: "Search conversations",
  clearSearch: "Clear search",
  noMatchingConversations: "No matching conversations.",
  noConversations: "No conversations yet.",
  messageActions: "Message actions",
  edit: "Edit",
  retry: "Retry",
  messageBranch: "Message branch",
  previousBranch: "Previous branch",
  nextBranch: "Next branch",
  branchPosition: (current: number, total: number) => `${current} of ${total}`,
  followUpQuestions: "Follow-up questions",
  responseFeedback: "Response feedback",
  helpful: "Helpful",
  notHelpful: "Not helpful",
  detail: "What could be better?",
  sendFeedback: "Send feedback",
  feedbackSent: "Feedback sent.",
  compareResponses: "Compare responses",
  noResponses: "No responses to compare.",
  collaborationActivity: "Collaboration activity",
  recipient: "to ",
  noActivity: "No activity yet.",
}
type Messages = typeof en
const messagesByLocale = {
  en,
  "zh-CN": {
    conversationHistory: "对话记录",
    searchConversations: "搜索对话",
    clearSearch: "清除搜索",
    noMatchingConversations: "没有匹配的对话。",
    noConversations: "暂无对话。",
    messageActions: "消息操作",
    edit: "编辑",
    retry: "重试",
    messageBranch: "消息分支",
    previousBranch: "上一分支",
    nextBranch: "下一分支",
    branchPosition: (current: number, total: number) => `第 ${current} / ${total} 个`,
    followUpQuestions: "后续问题",
    responseFeedback: "回复反馈",
    helpful: "有帮助",
    notHelpful: "没有帮助",
    detail: "还有哪些地方可以改进？",
    sendFeedback: "发送反馈",
    feedbackSent: "反馈已发送。",
    compareResponses: "比较回复",
    noResponses: "暂无可比较的回复。",
    collaborationActivity: "协作动态",
    recipient: "发给 ",
    noActivity: "暂无动态。",
  },
} satisfies Record<LimoLocale, Messages>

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

export function ConversationHistory({ items, currentId, onSelect, label }: ConversationHistoryProps) {
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
  const [query, setQuery] = useState("")
  const normalized = query.trim().toLowerCase()
  const visible = items.filter((item) =>
    [item.title, item.detail].some((text) => text?.toLowerCase().includes(normalized)),
  )
  const history = useRef<HTMLUListElement>(null)
  useRowSelection(history, "li:has([aria-current=true])", currentId, visible)
  return (
    <nav className="limo-prompt-stack" aria-label={label ?? messages.conversationHistory}>
      <Field label={messages.searchConversations}>
        <SearchField clearLabel={messages.clearSearch} value={query} onValueChange={setQuery} />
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
          <div role="status">
            {normalized ? messages.noMatchingConversations : messages.noConversations}
          </div>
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
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
  if (copyText === undefined && !onEdit && !onRetry) return null
  return (
    <div className="limo-prompt-actions" role="group" aria-label={messages.messageActions}>
      {copyText !== undefined && <CopyButton size="sm" text={copyText} copy={copy} disabled={disabled} />}
      {onEdit && (
        <Button variant="ghost" size="sm" onClick={onEdit} disabled={disabled}>
          {messages.edit}
        </Button>
      )}
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} disabled={disabled}>
          {messages.retry}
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
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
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
      <div
        className="limo-prompt-actions limo-message-branches"
        role="group"
        aria-label={messages.messageBranch}
      >
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={messages.previousBranch}
          disabled={index === 0}
          onClick={() => navigate(index - 1)}
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </Button>
        <span role="status">{messages.branchPosition(index + 1, branches.length)}</span>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={messages.nextBranch}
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
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
  return (
    <PromptSuggestions
      label={messages.followUpQuestions}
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
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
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
    <div
      className="limo-prompt-stack limo-response-feedback"
      aria-label={messages.responseFeedback}
      role="group"
    >
      <div className="limo-prompt-actions">
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={rating === "positive"}
          onClick={() => choose("positive")}
        >
          <ThumbsUp size={15} aria-hidden="true" /> {messages.helpful}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          ref={negative}
          aria-pressed={rating === "negative"}
          onClick={() => choose("negative")}
        >
          <ThumbsDown size={15} aria-hidden="true" /> {messages.notHelpful}
        </Button>
      </div>
      <AdaptiveHeight className="limo-feedback-detail" contentClassName="limo-prompt-stack">
        {rating === "negative" && onDetailSubmit && !sent && (
          <>
            <Field label={messages.detail}>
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
              {messages.sendFeedback}
            </Button>
          </>
        )}
        {sent && rating === "negative" && <div role="status">{messages.feedbackSent}</div>}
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
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
  const id = useId()
  const [local, setLocal] = useState(defaultValue)
  const comparison = (
    <fieldset className="limo-comparison">
      <legend>{messages.compareResponses}</legend>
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
      {!variants.length && <div role="status">{messages.noResponses}</div>}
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

export function CollaborationStream({ events, label }: CollaborationStreamProps) {
  const { locale } = useLimoLocale()
  const messages = messagesByLocale[locale]
  return (
    <div
      role="log"
      aria-label={label ?? messages.collaborationActivity}
      aria-relevant="additions text"
      className="limo-prompt-stack"
    >
      <AdaptiveHeight className="limo-collaboration-stream">
        {events.length ? (
          <ol className="limo-prompt-list limo-collaboration-list">
            {events.map((event) => (
              <li key={event.id}>
                <div className="limo-collaboration-meta">
                  <strong>{event.author}</strong>
                  {event.recipient && (
                    <span>
                      {messages.recipient}
                      {event.recipient}
                    </span>
                  )}
                  {event.kind && <span>{event.kind}</span>}
                  {event.time && <time dateTime={event.dateTime}>{event.time}</time>}
                </div>
                <div>{event.content}</div>
              </li>
            ))}
          </ol>
        ) : (
          <div>{messages.noActivity}</div>
        )}
      </AdaptiveHeight>
    </div>
  )
}
