"use client"

import { clsx } from "clsx"
import {
  ArrowUp,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  RotateCcw,
  X,
} from "lucide-react"
import { useId, useMemo, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Avatar } from "../controls/status.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { CommentThread, type DiscussionComment } from "./planning-collaboration.js"
import { useMarkers, usePinLayout, validPins } from "./CommentPinLayout.js"

export interface CommentPinThread extends DiscussionComment {
  /** Physical positions relative to the top left of the artwork, from 0 to 1. */
  x: number
  y: number
  resolved?: boolean
  unread?: boolean
}

export interface CommentPinProps {
  label: string
  /** Static content. Its rendered bounds define the coordinate system. */
  children: ReactNode
  /** Use unique, stable IDs. Out-of-bounds points and repeated IDs are ignored. */
  threads: readonly CommentPinThread[]
  activeId: string | null
  onActiveChange: (id: string | null) => void
  /** Return false to keep a rejected draft. The host owns saved comments. */
  onReply?: (id: string, body: string) => void | false
  onResolvedChange?: (id: string, resolved: boolean) => void
  className?: string
}

const en = {
  comments: (count: number) => (count === 1 ? "1 comment" : count + " comments"),
  empty: "No comments",
  unread: "Unread",
  resolved: "Resolved",
  resolve: "Resolve comment",
  reopen: "Reopen comment",
  previous: "Previous comment",
  next: "Next comment",
  close: "Close comment",
  reply: "Reply",
  send: "Send reply",
  position: (current: number, total: number) => "Comment " + current + " of " + total,
}
const labels = {
  en,
  "zh-CN": {
    comments: (count) => count + " 条批注",
    empty: "暂无批注",
    unread: "未读",
    resolved: "已解决",
    resolve: "解决批注",
    reopen: "重新打开批注",
    previous: "上一条批注",
    next: "下一条批注",
    close: "关闭批注",
    reply: "回复",
    send: "发送回复",
    position: (current, total) => "第 " + current + " 条批注，共 " + total + " 条",
  },
} satisfies Record<LimoLocale, typeof en>

function Faces({ threads }: { threads: readonly CommentPinThread[] }) {
  const authors = Array.from(new Map(threads.map((t) => [t.author, t])).values())
  return (
    <span className="limo-pin-faces" aria-hidden>
      {authors.slice(0, threads.length > 9 ? 1 : 2).map(({ author, avatar }) => (
        <Avatar key={author} size="sm" src={avatar} fallback={author.slice(0, 1)} />
      ))}
      {threads.length > 1 && <strong>{threads.length > 99 ? "99+" : threads.length}</strong>}
      {threads.some((t) => t.unread) && <span className="limo-pin-unread" />}
    </span>
  )
}

function Reply({ thread, onReply }: { thread?: CommentPinThread; onReply: CommentPinProps["onReply"] }) {
  const { locale } = useLimoLocale()
  const t = labels[locale]
  const [drafts, change] = useState<ReadonlyMap<string, string>>(new Map())
  const input = useRef<HTMLTextAreaElement>(null)
  if (!thread || thread.resolved || !onReply) return null
  const id = thread.id
  const draft = drafts.get(id) ?? ""
  function write(value: string) {
    change((previous) => new Map(previous).set(id, value))
  }
  function send() {
    if (!draft.trim() || onReply?.(id, draft.trim()) === false) return
    write("")
    input.current?.focus()
  }
  return (
    <div className="limo-pin-reply">
      <textarea
        ref={input}
        key={id}
        rows={1}
        maxLength={4000}
        aria-label={t.reply}
        placeholder={t.reply}
        value={draft}
        onChange={(e) => write(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return
          e.preventDefault()
          send()
        }}
      />
      <button type="button" aria-label={t.send} disabled={!draft.trim()} onClick={send}>
        <ArrowUp size={17} aria-hidden />
      </button>
    </div>
  )
}

function usePinFocus(activeId: string | undefined) {
  const close = useRef<HTMLButtonElement>(null)
  const selected = useRef<HTMLButtonElement>(null)
  const requested = useRef<string | null>(null)
  usePinLayout(() => {
    if (activeId && requested.current === activeId) close.current?.focus()
    requested.current = null
  }, [activeId])
  return { close, selected, requested }
}

export function CommentPin({
  label,
  children,
  threads,
  activeId,
  onActiveChange,
  onReply,
  onResolvedChange,
  className,
}: CommentPinProps) {
  const { locale } = useLimoLocale()
  const t = labels[locale]
  const id = useId()
  const items = useMemo(() => validPins(threads), [threads])
  const { frame, markers } = useMarkers(items)
  const index = items.findIndex((thread) => thread.id === activeId)
  const current = items[index]
  const focus = usePinFocus(current?.id)
  // Keep the same button mounted when a resize folds a focused marker into its neighbour.
  const [focusedId, setFocusedId] = useState<string>()
  function dismiss() {
    focus.selected.current?.focus()
    onActiveChange(null)
  }
  function move(step: number) {
    onActiveChange(items[(index + items.length + step) % items.length].id)
  }
  return (
    <section
      aria-label={label}
      className={clsx("limo-comment-pin", className)}
      onKeyDown={(event) => {
        if (!current || event.key !== "Escape" || event.nativeEvent.isComposing || event.defaultPrevented)
          return
        event.stopPropagation()
        event.preventDefault()
        dismiss()
      }}
    >
      <div className="limo-pin-frame" ref={frame}>
        {children}
        {markers.map(({ threads: group, left, top, width, above, right }) => {
          const active = group.some((item) => item.id === current?.id)
          const authors = [...new Set(group.map((item) => item.author))]
          const targetId = group.find((item) => item.id === focusedId)?.id ?? group[0].id
          const name = [
            t.comments(group.length),
            authors.join(", "),
            group.some((item) => item.unread) && t.unread,
            group.every((item) => item.resolved) && t.resolved,
          ]
            .filter(Boolean)
            .join(" · ")
          return (
            <button
              key={targetId}
              onFocus={() => setFocusedId(targetId)}
              className="limo-pin-target"
              type="button"
              ref={active ? focus.selected : undefined}
              style={{ left, top, width }}
              data-right={right || undefined}
              data-above={above || undefined}
              aria-label={name}
              aria-controls={id}
              aria-expanded={active}
              onClick={(event) => {
                if (active) return dismiss()
                const nextId = event.detail ? group[0].id : targetId
                focus.requested.current = nextId
                onActiveChange(nextId)
              }}
            >
              <Faces threads={group} />
            </button>
          )
        })}
      </div>
      <AdaptiveHeight>
        <div className="limo-pin-bar">
          <div role="status" aria-label={current ? t.position(index + 1, items.length) : undefined}>
            <MessageCircle aria-hidden size={16} />
            {current ? (
              <span aria-hidden>
                {index + 1} / {items.length}
              </span>
            ) : items.length ? (
              t.comments(items.length)
            ) : (
              t.empty
            )}
          </div>
          {current && (
            <>
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    className="limo-pin-nav"
                    aria-label={t.previous}
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft size={17} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="limo-pin-nav"
                    aria-label={t.next}
                    onClick={() => move(1)}
                  >
                    <ChevronRight size={17} aria-hidden />
                  </button>
                </>
              )}
              {onResolvedChange && (
                <button
                  type="button"
                  aria-label={current.resolved ? t.reopen : t.resolve}
                  title={current.resolved ? t.reopen : t.resolve}
                  onClick={() => onResolvedChange(current.id, !current.resolved)}
                >
                  {current.resolved ? (
                    <RotateCcw size={16} aria-hidden />
                  ) : (
                    <CheckCircle2 size={17} aria-hidden />
                  )}
                </button>
              )}
              <button type="button" aria-label={t.close} ref={focus.close} onClick={dismiss}>
                <X size={16} aria-hidden />
              </button>
            </>
          )}
        </div>
        <div id={id} hidden={!current} className="limo-pin-detail">
          {current && <CommentThread comments={[current]} label={t.position(index + 1, items.length)} />}
          {current?.resolved && (
            <div className="limo-pin-resolved">
              <CheckCheck size={16} aria-hidden />
              {t.resolved}
            </div>
          )}
          <Reply thread={current} onReply={onReply} />
        </div>
      </AdaptiveHeight>
    </section>
  )
}
