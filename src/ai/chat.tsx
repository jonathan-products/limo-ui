"use client"

import { useComposerAttachments } from "./ComposerAttachments.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Switch } from "../controls/choices.js"
import { LiveRegion } from "../foundations/content.js"
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { ArrowUp, Navigation, Pencil, Plus, Square, X } from "lucide-react"
import { clsx } from "clsx"
import { ChatMessageList, type ChatMessageListHandle } from "./ChatMessageList.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  placeholder: "Ask anything...",
  message: "Message",
  attachFiles: "Attach files",
  addAttachment: "Add attachment",
  stop: "Stop response",
  send: "Send message",
  retry: "Retry",
  queuedFollowUps: "Queued follow-ups",
  autoSendNext: "Auto-send next",
  steer: (text: string) => "Steer now: " + text,
  edit: (text: string) => "Edit follow-up: " + text,
  remove: (text: string) => "Remove follow-up: " + text,
  queueCount: (count: number) => (count === 1 ? "1 follow-up queued" : `${count} follow-ups queued`),
}
const messagesByLocale = {
  en,
  "zh-CN": {
    placeholder: "问问我吧…",
    message: "消息",
    attachFiles: "附加文件",
    addAttachment: "添加附件",
    stop: "停止回复",
    send: "发送消息",
    retry: "重试",
    queuedFollowUps: "排队的后续消息",
    autoSendNext: "自动发送下一条",
    steer: (text: string) => "立即引导：" + text,
    edit: (text: string) => "编辑后续消息：" + text,
    remove: (text: string) => "移除后续消息：" + text,
    queueCount: (count: number) => `${count} 条后续消息已排队`,
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, (typeof en)[keyof typeof en]>>

export interface QueuedFollowUp {
  id: string
  text: string
}

export interface ChatComposerProps {
  onSend: (message: string, files: readonly File[]) => void
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  label?: string
  disabled?: boolean
  loading?: boolean
  onStop?: () => void
  allowAttachments?: boolean
  accept?: string
  /** With allowAttachments, collapse a paste of this many Unicode code points into an editable .txt file. */
  pasteTextThreshold?: number
  /** Call preventDefault() to take ownership of the paste. */
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void
  actions?: ReactNode
  className?: string
  queuedMessages?: readonly QueuedFollowUp[]
  defaultQueuedMessages?: readonly QueuedFollowUp[]
  onQueueMessage?: (message: string) => void
  onSteerQueued?: (id: string) => void
  onEditQueued?: (id: string) => void
  onRemoveQueued?: (id: string) => void
  autoSendNext?: boolean
  defaultAutoSendNext?: boolean
  onAutoSendNextChange?: (enabled: boolean) => void
}

function queueingEnabled({
  queuedMessages,
  defaultQueuedMessages,
  onQueueMessage,
  onSteerQueued,
  onEditQueued,
  onRemoveQueued,
  autoSendNext,
  defaultAutoSendNext,
  onAutoSendNextChange,
}: ChatComposerProps) {
  return (
    queuedMessages !== undefined ||
    defaultQueuedMessages !== undefined ||
    onQueueMessage != null ||
    onSteerQueued != null ||
    onEditQueued != null ||
    onRemoveQueued != null ||
    autoSendNext !== undefined ||
    defaultAutoSendNext !== undefined ||
    onAutoSendNextChange != null
  )
}

export function ChatComposer({
  onSend,
  value,
  defaultValue = "",
  onValueChange,
  placeholder,
  label,
  disabled,
  loading,
  onStop,
  allowAttachments,
  accept,
  pasteTextThreshold,
  onPaste,
  actions,
  className,
  queuedMessages,
  defaultQueuedMessages,
  onQueueMessage,
  onSteerQueued,
  onEditQueued,
  onRemoveQueued,
  autoSendNext,
  defaultAutoSendNext,
  onAutoSendNextChange,
}: ChatComposerProps) {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  const [draft, setDraft] = useState(defaultValue)
  const [innerQueue, setInnerQueue] = useState<QueuedFollowUp[]>(() => [...(defaultQueuedMessages ?? [])])
  const [innerAutoSend, setInnerAutoSend] = useState(Boolean(defaultAutoSendNext))
  const [reduceMotion, setReduceMotion] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const itemRefs = useRef(new Map<string, HTMLLIElement>())
  const ids = useRef(0)
  const pendingFocus = useRef<string | "composer" | null>(null)
  const wasLoading = useRef(Boolean(loading))
  const text = value ?? draft
  const queueEnabled = queueingEnabled({
    onSend,
    queuedMessages,
    defaultQueuedMessages,
    onQueueMessage,
    onSteerQueued,
    onEditQueued,
    onRemoveQueued,
    autoSendNext,
    defaultAutoSendNext,
    onAutoSendNextChange,
  })
  const controlledQueue = queuedMessages !== undefined
  const queue = controlledQueue ? queuedMessages : innerQueue
  const autoSendOn = autoSendNext ?? innerAutoSend
  const queueRef = useRef(queue)
  const autoSendRef = useRef(autoSendOn)
  const sendRef = useRef(onSend)
  queueRef.current = queue
  autoSendRef.current = autoSendOn
  sendRef.current = onSend
  const intake = useComposerAttachments({
    input,
    disabled,
    allowAttachments,
    accept,
    pasteTextThreshold,
    onPaste,
  })
  const pending = intake.files
  const canSend = !disabled && !loading && !intake.blocked && Boolean(text.trim() || pending.length)
  function edit(next: string) {
    if (value === undefined) setDraft(next)
    onValueChange?.(next)
  }
  function send() {
    if (!canSend) return
    onSend(text.trim(), pending)
    edit("")
    intake.clear()
    input.current?.focus()
  }
  function setItemNode(id: string, node: HTMLLIElement | null) {
    if (node) itemRefs.current.set(id, node)
    else itemRefs.current.delete(id)
  }
  function withdraw(id: string, reason: "steer" | "edit" | "remove" | "auto") {
    const index = queue.findIndex((item) => item.id === id)
    if (index < 0) return
    const remaining = queue.filter((item) => item.id !== id)
    if (reason === "edit") pendingFocus.current = "composer"
    else if (reason !== "auto") pendingFocus.current = remaining[index]?.id ?? remaining[index - 1]?.id ?? "composer"
    if (!controlledQueue) setInnerQueue(remaining)
    if (reason === "steer") onSteerQueued?.(id)
    else if (reason === "edit") onEditQueued?.(id)
    else onRemoveQueued?.(id)
    if (reason !== "auto") {
      queueMicrotask(() => {
        const token = pendingFocus.current
        if (!token) return
        pendingFocus.current = null
        if (token === "composer") input.current?.focus()
        else itemRefs.current.get(token)?.focus()
      })
    }
  }
  function queueDraft() {
    const next = text.trim()
    if (disabled || !next) return
    if (!controlledQueue) {
      ids.current += 1
      setInnerQueue((current) => [...current, { id: `queued-${ids.current}`, text: next }])
    }
    onQueueMessage?.(next)
    edit("")
  }
  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === "ArrowUp" && text === "" && queue.length > 0) {
      event.preventDefault()
      itemRefs.current.get(queue[queue.length - 1]!.id)?.focus()
      return
    }
    if (event.key !== "Enter" || event.shiftKey) return
    event.preventDefault()
    if (loading && queueEnabled) queueDraft()
    else send()
  }
  function onQueueKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      input.current?.focus()
      return
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
    const index = queue.findIndex((item) => {
      const node = itemRefs.current.get(item.id)
      return node === event.target || Boolean(node?.contains(event.target as Node))
    })
    if (index < 0) return
    event.preventDefault()
    if (event.key === "ArrowUp") itemRefs.current.get(queue[Math.max(0, index - 1)]!.id)?.focus()
    else if (index === queue.length - 1) input.current?.focus()
    else itemRefs.current.get(queue[index + 1]!.id)?.focus()
  }
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!media) return
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener?.("change", sync)
    return () => media.removeEventListener?.("change", sync)
  }, [])
  useEffect(() => {
    const previously = wasLoading.current
    wasLoading.current = Boolean(loading)
    if (!previously || loading || !autoSendRef.current) return
    const next = queueRef.current[0]
    if (!next) return
    withdraw(next.id, "auto")
    sendRef.current(next.text, [])
  }, [loading])
  const showQueue = queueEnabled && (Boolean(loading) || queue.length > 0)
  return (
    <div
      className={clsx("limo-composer", className)}
      onDrop={intake.drop}
      onDragOver={(event) => {
        if (allowAttachments && event.dataTransfer.types.includes("Files")) event.preventDefault()
      }}
    >
      <AdaptiveHeight contentClassName="limo-draft-content">
        {showQueue && (
          <div className="limo-queue">
            <div className="limo-queue-head">
              <LiveRegion role="status" className="limo-queue-live">
                {copy.queueCount(queue.length)}
              </LiveRegion>
              <Switch
                label={copy.autoSendNext}
                labelPosition="start"
                checked={autoSendOn}
                disabled={disabled}
                onCheckedChange={(checked) => {
                  const enabled = Boolean(checked)
                  if (autoSendNext === undefined) setInnerAutoSend(enabled)
                  onAutoSendNextChange?.(enabled)
                }}
              />
            </div>
            {queue.length > 0 && (
              <AdaptiveHeight>
                <ul
                  className="limo-queue-list"
                  aria-label={copy.queuedFollowUps}
                  data-limo-motion={reduceMotion ? "reduce" : undefined}
                  onKeyDown={onQueueKeyDown}
                >
                  {queue.map((item) => (
                    <li
                      key={item.id}
                      ref={(node) => setItemNode(item.id, node)}
                      className="limo-queue-item"
                      tabIndex={0}
                      aria-label={item.text}
                    >
                      <p className="limo-queue-text">{item.text}</p>
                      <div className="limo-queue-actions">
                        <button
                          type="button"
                          className="limo-queue-action"
                          disabled={disabled || !loading}
                          aria-label={copy.steer(item.text)}
                          onClick={() => withdraw(item.id, "steer")}
                        >
                          <Navigation size={14} aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="limo-queue-action"
                          disabled={disabled}
                          aria-label={copy.edit(item.text)}
                          onClick={() => {
                            edit(item.text)
                            pendingFocus.current = "composer"
                            withdraw(item.id, "edit")
                          }}
                        >
                          <Pencil size={14} aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="limo-queue-action"
                          disabled={disabled}
                          aria-label={copy.remove(item.text)}
                          onClick={() => withdraw(item.id, "remove")}
                        >
                          <X size={14} aria-hidden />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </AdaptiveHeight>
            )}
          </div>
        )}
        {intake.attachments}
        <textarea
          onPaste={intake.paste}
          rows={2}
          ref={input}
          aria-label={label ?? copy.message}
          placeholder={placeholder ?? copy.placeholder}
          disabled={disabled}
          value={text}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={onComposerKeyDown}
        />
        <div className="limo-composer-row">
          {allowAttachments && (
            <>
              <input
                hidden
                type="file"
                multiple
                aria-label={copy.attachFiles}
                accept={accept}
                ref={picker}
                disabled={disabled}
                onChange={(e) => {
                  intake.add(e.target.files ?? [])
                  e.target.value = ""
                }}
              />
              <button
                className="limo-composer-add"
                type="button"
                disabled={disabled}
                aria-label={copy.addAttachment}
                onClick={() => picker.current?.click()}
              >
                <Plus size={18} />
              </button>
            </>
          )}
          {intake.control}
          {actions}
          {loading && onStop ? (
            <button className="limo-send" type="button" onClick={onStop} aria-label={copy.stop}>
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              className="limo-send"
              type="button"
              onClick={send}
              aria-label={copy.send}
              disabled={!canSend}
            >
              <ArrowUp size={19} strokeWidth={2.3} />
            </button>
          )}
        </div>
      </AdaptiveHeight>
    </div>
  )
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: ReactNode
}
export interface AIChatProps extends ChatComposerProps {
  /** Opt in to windowing for long conversations. */
  virtualized?: boolean
  messageListRef?: import("react").Ref<ChatMessageListHandle>
  messages: readonly ChatMessage[]
  emptyState?: ReactNode
  error?: ReactNode
  onRetry?: () => void
  conversationLabel?: string
  /** Show the jump-to-latest control when reading earlier messages. Defaults to true. */
  showScrollToBottom?: boolean
  scrollToBottomLabel?: string
  newOutputLabel?: string
}
export function AIChat({
  virtualized = false,
  messageListRef,
  messages,
  emptyState,
  error,
  onRetry,
  conversationLabel,
  showScrollToBottom = true,
  scrollToBottomLabel,
  newOutputLabel,
  className,
  ...composer
}: AIChatProps) {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  return (
    <div className={clsx("limo-chat", className)}>
      <AdaptiveHeight className="limo-history" contentClassName="limo-history-content">
        <ChatMessageList
          ref={messageListRef}
          messages={messages}
          virtualized={virtualized}
          loading={composer.loading}
          emptyState={emptyState}
          conversationLabel={conversationLabel}
          showScrollToBottom={showScrollToBottom}
          scrollToBottomLabel={scrollToBottomLabel}
          newOutputLabel={newOutputLabel}
        />
        {error && (
          <div role="alert" className="limo-chat-error">
            {error}{" "}
            {onRetry && (
              <button type="button" onClick={onRetry}>
                {copy.retry}
              </button>
            )}
          </div>
        )}
      </AdaptiveHeight>
      <ChatComposer {...composer} />
    </div>
  )
}
