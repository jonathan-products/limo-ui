"use client"

import { clsx } from "clsx"
import { useId, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Select } from "../controls/choices.js"
import { Textarea } from "../controls/fields.js"
import { Avatar, Badge } from "../controls/status.js"
import { Link, Text } from "../foundations/layout.js"

export interface ActivityItem {
  id: string
  title: ReactNode
  details?: ReactNode
  dateTime: string
  timeLabel: string
}

export interface ActivityTimelineProps {
  items: readonly ActivityItem[]
  label?: string
  emptyLabel?: string
  className?: string
}

export function ActivityTimeline({
  items,
  label = "Activity",
  emptyLabel = "No recent activity",
  className,
}: ActivityTimelineProps) {
  if (!items.length)
    return (
      <Text size="sm" tone="muted" className={className}>
        {emptyLabel}
      </Text>
    )
  return (
    <ol aria-label={label} className={clsx("limo-activity-timeline", className)}>
      {items.map((item) => (
        <li key={item.id}>
          <Text weight="semibold" size="sm">
            {item.title}
          </Text>
          <Text as="span" tone="muted" size="xs">
            <time dateTime={item.dateTime}>{item.timeLabel}</time>
          </Text>
          {item.details != null && (
            <Text tone="muted" size="sm">
              {item.details}
            </Text>
          )}
        </li>
      ))}
    </ol>
  )
}

export interface ThreadComment {
  id: string
  author: string
  body: string
  avatar?: string
  time?: { dateTime: string; label: string }
}

export interface DiscussionComment extends ThreadComment {
  replies?: readonly ThreadComment[]
}

export interface CommentThreadProps {
  comments: readonly DiscussionComment[]
  onComment?: (body: string, replyTo?: string) => void
  label?: string
  emptyLabel?: string
  maxLength?: number
  className?: string
}

function CommentContent({ comment }: { comment: ThreadComment }) {
  return (
    <div className="limo-comment">
      <Avatar size="sm" src={comment.avatar} aria-hidden="true" fallback={comment.author.slice(0, 1)} />
      <div>
        <Text weight="semibold" size="sm">
          {comment.author}
        </Text>
        {comment.time && (
          <Text size="xs" tone="muted">
            <time dateTime={comment.time.dateTime}>{comment.time.label}</time>
          </Text>
        )}
        <Text size="sm" className="limo-comment-body">
          {comment.body}
        </Text>
      </div>
    </div>
  )
}

export function CommentThread({
  comments,
  onComment,
  label = "Comments",
  emptyLabel = "No comments yet",
  maxLength = 4000,
  className,
}: CommentThreadProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const fieldId = useId()
  const [replyId, setReplyId] = useState<string>()
  const [draft, setDraft] = useState("")
  const replyTo = comments.find(({ id }) => id === replyId)
  return (
    <section aria-label={label} className={clsx("limo-comment-thread", className)}>
      <AdaptiveHeight>
        {comments.length ? (
          <ol>
            {comments.map((comment) => (
              <li key={comment.id}>
                <CommentContent comment={comment} />
                {onComment && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Reply to ${comment.author}`}
                    onClick={() => {
                      setReplyId(comment.id)
                      input.current?.focus()
                    }}
                  >
                    Reply
                  </Button>
                )}
                {!!comment.replies?.length && (
                  <ol>
                    {comment.replies.map((reply) => (
                      <li key={reply.id}>
                        <CommentContent comment={reply} />
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <Text size="sm" tone="muted">
            {emptyLabel}
          </Text>
        )}
      </AdaptiveHeight>
      {onComment && (
        <form
          className="limo-comment-form"
          onSubmit={(event) => {
            event.preventDefault()
            const body = draft.trim()
            if (!body || body.length > maxLength) return
            onComment(body, replyTo?.id)
            setDraft("")
            setReplyId(undefined)
            input.current?.focus()
          }}
        >
          <label htmlFor={fieldId}>{replyTo ? `Reply to ${replyTo.author}` : "Comment"}</label>
          <Textarea
            id={fieldId}
            ref={input}
            rows={3}
            maxLength={maxLength}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <div>
            <Button size="sm" type="submit" disabled={!draft.trim() || draft.length > maxLength}>
              {replyTo ? "Post reply" : "Post comment"}
            </Button>
            {replyTo && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setReplyId(undefined)
                  input.current?.focus()
                }}
              >
                Cancel reply
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}

export interface AssigneePerson {
  id: string
  name: string
  disabled?: boolean
}

export interface AssigneePickerProps {
  people: readonly AssigneePerson[]
  value: string | null
  onValueChange: (id: string | null) => void
  label?: string
  unassignedLabel?: string
  disabled?: boolean
}

export function AssigneePicker({
  people,
  value,
  onValueChange,
  label = "Assignee",
  unassignedLabel = "Unassigned",
  disabled,
}: AssigneePickerProps) {
  const options = [
    { value: "none", label: unassignedLabel },
    ...people.map(({ id, name, disabled }) => ({ value: `person:${id}`, label: name, disabled })),
  ]
  return (
    <Select
      aria-label={label}
      options={options}
      value={value === null ? "none" : `person:${value}`}
      placeholder={unassignedLabel}
      disabled={disabled}
      onValueChange={(next) => onValueChange(next === "none" ? null : next.slice("person:".length))}
    />
  )
}

export interface PresencePerson {
  id: string
  name: string
  avatar?: string
  status: "online" | "away" | "offline"
}

export interface LivePresenceProps {
  people: readonly PresencePerson[]
  label?: string
  statusLabels?: Partial<Record<PresencePerson["status"], string>>
  emptyLabel?: string
  className?: string
}

const presenceNames = { online: "Online", away: "Away", offline: "Offline" } as const
const presenceTones = { online: "success", away: "warning", offline: "neutral" } as const

export function LivePresence({
  people,
  label = "Live presence",
  statusLabels,
  emptyLabel = "Nobody is here",
  className,
}: LivePresenceProps) {
  if (!people.length)
    return (
      <Text size="sm" tone="muted" className={className}>
        {emptyLabel}
      </Text>
    )
  return (
    <ul aria-label={label} className={clsx("limo-live-presence", className)}>
      {people.map((person) => (
        <li key={person.id}>
          <Avatar size="sm" aria-hidden="true" src={person.avatar} fallback={person.name.slice(0, 1)} />
          <Text as="span" size="sm">
            {person.name}
          </Text>
          <Badge tone={presenceTones[person.status]}>
            {statusLabels?.[person.status] ?? presenceNames[person.status]}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

export interface InboxNotification {
  id: string
  title: string
  detail?: ReactNode
  href?: string
  read: boolean
  time?: { dateTime: string; label: string }
}

export interface NotificationCenterProps {
  items: readonly InboxNotification[]
  onMarkRead?: (id: string) => void
  label?: string
  className?: string
}

export function NotificationCenter({
  items,
  onMarkRead,
  label = "Notifications",
  className,
}: NotificationCenterProps) {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const unreadButton = useRef<HTMLButtonElement>(null)
  const filtered = unreadOnly ? items.filter(({ read }) => !read) : items
  return (
    <section aria-label={label} className={clsx("limo-notification-center", className)}>
      <div role="group" aria-label="Filter notifications" className="limo-notification-filters">
        <Button
          size="sm"
          variant={unreadOnly ? "ghost" : "secondary"}
          aria-pressed={!unreadOnly}
          onClick={() => setUnreadOnly(false)}
        >
          All
        </Button>
        <Button
          size="sm"
          variant={unreadOnly ? "secondary" : "ghost"}
          ref={unreadButton}
          aria-pressed={unreadOnly}
          onClick={() => setUnreadOnly(true)}
        >
          Unread
        </Button>
      </div>
      <AdaptiveHeight>
        {filtered.length ? (
          <ul>
            {filtered.map((item) => (
              <li key={item.id} tabIndex={-1}>
                <div>
                  <Text weight="semibold" size="sm">
                    {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
                  </Text>
                  {item.time && (
                    <Text size="xs" tone="muted">
                      <time dateTime={item.time.dateTime}>{item.time.label}</time>
                    </Text>
                  )}
                  {item.detail != null && (
                    <Text size="sm" tone="muted">
                      {item.detail}
                    </Text>
                  )}
                </div>
                {!item.read &&
                  (onMarkRead ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Mark ${item.title} as read`}
                      onClick={(event) => {
                        if (unreadOnly) unreadButton.current?.focus()
                        else event.currentTarget.closest("li")?.focus()
                        onMarkRead(item.id)
                      }}
                    >
                      Mark read
                    </Button>
                  ) : (
                    <Badge tone="accent">Unread</Badge>
                  ))}
              </li>
            ))}
          </ul>
        ) : (
          <Text size="sm" tone="muted" role="status">
            {unreadOnly ? "No unread notifications" : "No notifications"}
          </Text>
        )}
      </AdaptiveHeight>
    </section>
  )
}
