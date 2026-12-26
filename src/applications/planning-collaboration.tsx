"use client"

import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { useId, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Select } from "../controls/choices.js"
import { Textarea } from "../controls/fields.js"
import { Avatar, Badge } from "../controls/status.js"
import { Link, Text } from "../foundations/layout.js"
import { ActivityTime, useActivityClock } from "./ActivityTime.js"

type CollaborationLabels = {
  activity: string
  noActivity: string
  comments: string
  noComments: string
  reply: string
  replyTo: (name: string) => string
  comment: string
  postReply: string
  postComment: string
  cancelReply: string
  assignee: string
  unassigned: string
}
const collaborationLabels = {
  en: {
    activity: "Activity",
    noActivity: "No recent activity",
    comments: "Comments",
    noComments: "No comments yet",
    reply: "Reply",
    replyTo: (name) => `Reply to ${name}`,
    comment: "Comment",
    postReply: "Post reply",
    postComment: "Post comment",
    cancelReply: "Cancel reply",
    assignee: "Assignee",
    unassigned: "Unassigned",
  },
  "zh-CN": {
    activity: "动态",
    noActivity: "暂无近期动态",
    comments: "评论",
    noComments: "暂无评论",
    reply: "回复",
    replyTo: (name) => `回复 ${name}`,
    comment: "评论",
    postReply: "发布回复",
    postComment: "发表评论",
    cancelReply: "取消回复",
    assignee: "负责人",
    unassigned: "未分配",
  },
} satisfies Record<LimoLocale, CollaborationLabels>

export interface ActivityItem {
  id: string
  title: ReactNode
  details?: ReactNode
  dateTime: string
  timeLabel: string
  /** Opt in using an ISO instant with an explicit UTC offset. timeLabel remains the static fallback. */
  timeMode?: "relative" | "elapsed"
  /** Freeze the clock at this ISO instant instead of continuing to advance. */
  completedAt?: string
}

export interface ActivityTimelineProps {
  items: readonly ActivityItem[]
  label?: string
  emptyLabel?: string
  className?: string
}

export function ActivityTimeline({ items, label, emptyLabel, className }: ActivityTimelineProps) {
  const { locale } = useLimoLocale()
  const now = useActivityClock(items)
  const copy = collaborationLabels[locale]
  if (!items.length)
    return (
      <Text size="sm" tone="muted" className={className}>
        {emptyLabel ?? copy.noActivity}
      </Text>
    )
  return (
    <ol aria-label={label ?? copy.activity} className={clsx("limo-activity-timeline", className)}>
      {items.map((item) => (
        <li key={item.id} data-time-mode={item.timeMode}>
          <Text weight="semibold" size="sm">
            {item.title}
          </Text>
          <Text as="span" tone="muted" size="xs">
            <ActivityTime item={item} now={now} />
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
  label,
  emptyLabel,
  maxLength = 4000,
  className,
}: CommentThreadProps) {
  const { locale } = useLimoLocale()
  const copy = collaborationLabels[locale]
  const input = useRef<HTMLTextAreaElement>(null)
  const fieldId = useId()
  const [replyId, setReplyId] = useState<string>()
  const [draft, setDraft] = useState("")
  const replyTo = comments.find(({ id }) => id === replyId)
  return (
    <section aria-label={label ?? copy.comments} className={clsx("limo-comment-thread", className)}>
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
                    aria-label={copy.replyTo(comment.author)}
                    onClick={() => {
                      setReplyId(comment.id)
                      input.current?.focus()
                    }}
                  >
                    {copy.reply}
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
            {emptyLabel ?? copy.noComments}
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
          <label htmlFor={fieldId}>{replyTo ? copy.replyTo(replyTo.author) : copy.comment}</label>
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
              {replyTo ? copy.postReply : copy.postComment}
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
                {copy.cancelReply}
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
  label,
  unassignedLabel,
  disabled,
}: AssigneePickerProps) {
  const { locale } = useLimoLocale()
  const copy = collaborationLabels[locale]
  const unassigned = unassignedLabel ?? copy.unassigned
  const options = [
    { value: "none", label: unassigned },
    ...people.map(({ id, name, disabled }) => ({ value: `person:${id}`, label: name, disabled })),
  ]
  return (
    <Select
      aria-label={label ?? copy.assignee}
      options={options}
      value={value === null ? "none" : `person:${value}`}
      placeholder={unassigned}
      disabled={disabled}
      onValueChange={(next) => onValueChange(next === "none" ? null : next.slice("person:".length))}
    />
  )
}

type PresenceLabels = {
  live: string
  nobody: string
  online: string
  away: string
  offline: string
  notifications: string
  filter: string
  all: string
  unread: string
  markRead: string
  markTitle: (title: string) => string
  noUnread: string
  noNotifications: string
}
const presenceMessages = {
  en: {
    live: "Live presence",
    nobody: "Nobody is here",
    online: "Online",
    away: "Away",
    offline: "Offline",
    notifications: "Notifications",
    filter: "Filter notifications",
    all: "All",
    unread: "Unread",
    markRead: "Mark read",
    markTitle: (title) => `Mark ${title} as read`,
    noUnread: "No unread notifications",
    noNotifications: "No notifications",
  },
  "zh-CN": {
    live: "在线状态",
    nobody: "当前无人在线",
    online: "在线",
    away: "离开",
    offline: "离线",
    notifications: "通知",
    filter: "筛选通知",
    all: "全部",
    unread: "未读",
    markRead: "标为已读",
    markTitle: (title) => `将 ${title} 标为已读`,
    noUnread: "没有未读通知",
    noNotifications: "暂无通知",
  },
} satisfies Record<LimoLocale, PresenceLabels>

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

const presenceTones = { online: "success", away: "warning", offline: "neutral" } as const

export function LivePresence({ people, label, statusLabels, emptyLabel, className }: LivePresenceProps) {
  const { locale } = useLimoLocale()
  const copy = presenceMessages[locale]
  if (!people.length)
    return (
      <Text size="sm" tone="muted" className={className}>
        {emptyLabel ?? copy.nobody}
      </Text>
    )
  return (
    <ul aria-label={label ?? copy.live} className={clsx("limo-live-presence", className)}>
      {people.map((person) => (
        <li key={person.id}>
          <Avatar size="sm" aria-hidden="true" src={person.avatar} fallback={person.name.slice(0, 1)} />
          <Text as="span" size="sm">
            {person.name}
          </Text>
          <Badge tone={presenceTones[person.status]}>
            {statusLabels?.[person.status] ?? copy[person.status]}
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

export function NotificationCenter({ items, onMarkRead, label, className }: NotificationCenterProps) {
  const { locale } = useLimoLocale()
  const copy = presenceMessages[locale]
  const [unreadOnly, setUnreadOnly] = useState(false)
  const unreadButton = useRef<HTMLButtonElement>(null)
  const filtered = unreadOnly ? items.filter(({ read }) => !read) : items
  return (
    <section
      aria-label={label ?? copy.notifications}
      className={clsx("limo-notification-center", className)}
    >
      <div role="group" aria-label={copy.filter} className="limo-notification-filters">
        <Button
          size="sm"
          variant={unreadOnly ? "ghost" : "secondary"}
          aria-pressed={!unreadOnly}
          onClick={() => setUnreadOnly(false)}
        >
          {copy.all}
        </Button>
        <Button
          size="sm"
          variant={unreadOnly ? "secondary" : "ghost"}
          ref={unreadButton}
          aria-pressed={unreadOnly}
          onClick={() => setUnreadOnly(true)}
        >
          {copy.unread}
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
                      aria-label={copy.markTitle(item.title)}
                      onClick={(event) => {
                        if (unreadOnly) unreadButton.current?.focus()
                        else event.currentTarget.closest("li")?.focus()
                        onMarkRead(item.id)
                      }}
                    >
                      {copy.markRead}
                    </Button>
                  ) : (
                    <Badge tone="accent">{copy.unread}</Badge>
                  ))}
              </li>
            ))}
          </ul>
        ) : (
          <Text size="sm" tone="muted" role="status">
            {unreadOnly ? copy.noUnread : copy.noNotifications}
          </Text>
        )}
      </AdaptiveHeight>
    </section>
  )
}
