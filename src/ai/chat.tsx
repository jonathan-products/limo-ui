"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRef, useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, Paperclip, Plus, Square, X } from "lucide-react"
import { clsx } from "clsx"
import { Button } from "../controls/actions.js"
import { useChatTail } from "./useChatTail.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ActivityFrame, type ActivityMotion } from "./activity.js"

const en = {
  placeholder: "Ask anything...",
  message: "Message",
  removeFile: "Remove ",
  attachFiles: "Attach files",
  addAttachment: "Add attachment",
  stop: "Stop response",
  send: "Send message",
  conversation: "Conversation",
  jump: "Jump to latest",
  unseen: "New output",
  user: "user",
  assistant: "assistant",
  system: "system",
  thinking: "Thinking…",
  retry: "Retry",
  separator: ": ",
  listSeparator: ", ",
}
const messagesByLocale = {
  en,
  "zh-CN": {
    placeholder: "问问我吧…",
    message: "消息",
    removeFile: "移除 ",
    attachFiles: "附加文件",
    addAttachment: "添加附件",
    stop: "停止回复",
    send: "发送消息",
    conversation: "对话",
    jump: "跳至最新消息",
    unseen: "有新内容",
    user: "用户",
    assistant: "助手",
    system: "系统",
    thinking: "正在思考…",
    retry: "重试",
    separator: "：",
    listSeparator: "，",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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
  actions?: ReactNode
  activity?: ActivityMotion
  className?: string
}

interface AttachmentProps {
  files: readonly File[]
  disabled?: boolean
  onRemove: (index: number) => void
}

function Attachments({ files, disabled, onRemove }: AttachmentProps) {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  return (
    <div className="limo-files">
      {files.map((file, i) => (
        <button
          type="button"
          key={i}
          disabled={disabled}
          aria-label={copy.removeFile + file.name}
          onClick={() => onRemove(i)}
        >
          <Paperclip size={13} />
          <span>{file.name}</span>
          <X size={12} />
        </button>
      ))}
    </div>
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
  actions,
  activity = false,
  className,
}: ChatComposerProps) {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  const [draft, setDraft] = useState(defaultValue)
  const [files, setFiles] = useState<readonly File[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const text = value ?? draft
  const pending = allowAttachments ? files : []
  const canSend = !disabled && !loading && Boolean(text.trim() || pending.length)
  function edit(next: string) {
    if (value === undefined) setDraft(next)
    onValueChange?.(next)
  }
  function send() {
    if (!canSend) return
    onSend(text.trim(), pending)
    edit("")
    setFiles([])
    input.current?.focus()
  }
  return (
    <ActivityFrame activity={activity} active={Boolean(loading)}>
      <div className={clsx("limo-composer", className)}>
        <AdaptiveHeight contentClassName="limo-draft-content">
          {pending.length > 0 && (
            <Attachments
              files={pending}
              disabled={disabled}
              onRemove={(index) => {
                setFiles((current) => current.filter((_, i) => index !== i))
                if (index === pending.length - 1) input.current?.focus()
              }}
            />
          )}
          <textarea
            rows={2}
            ref={input}
            aria-label={label ?? copy.message}
            placeholder={placeholder ?? copy.placeholder}
            disabled={disabled}
            value={text}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return
              e.preventDefault()
              send()
            }}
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
                    setFiles([...files, ...Array.from(e.target.files ?? [])])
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
    </ActivityFrame>
  )
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: ReactNode
}
export interface AIChatProps extends ChatComposerProps {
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
  const jumpLabel = scrollToBottomLabel ?? copy.jump
  const unseenLabel = newOutputLabel ?? copy.unseen
  const loading = Boolean(composer.loading)
  const visible = messages.length > 0 || loading
  const { log, content, setControl, state, onScroll, jump, noteScrollIntent } = useChatTail(
    messages,
    loading,
    visible,
  )
  return (
    <div className={clsx("limo-chat", className)}>
      <AdaptiveHeight className="limo-history" contentClassName="limo-history-content">
        {visible ? (
          <div className="limo-chat-viewport">
            <div
              className="limo-chat-log"
              role="log"
              aria-label={conversationLabel ?? copy.conversation}
              tabIndex={0}
              ref={log}
              onScroll={onScroll}
              onWheel={noteScrollIntent}
              onTouchMove={noteScrollIntent}
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) noteScrollIntent()
              }}
              onKeyDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  [" ", "ArrowDown", "ArrowUp", "Home", "End", "PageUp", "PageDown"].includes(event.key)
                ) {
                  noteScrollIntent()
                }
              }}
            >
              <div className="limo-chat-messages" ref={content}>
                {messages.map((message) => (
                  <div key={message.id} className="limo-message" data-role={message.role}>
                    <span className="limo-visually-hidden" data-limo-role-label="">
                      {copy[message.role]}
                      {copy.separator}
                    </span>
                    {message.content}
                  </div>
                ))}
              </div>
              {loading && (
                <span className="limo-thinking" role="status">
                  {copy.thinking}
                </span>
              )}
            </div>
            {showScrollToBottom && state !== "pinned" && (
              <Button
                size="sm"
                variant="secondary"
                className="limo-chat-jump"
                ref={setControl}
                aria-label={state === "unseen" ? jumpLabel + copy.listSeparator + unseenLabel : jumpLabel}
                onClick={jump}
              >
                <ArrowDown size={14} aria-hidden="true" />
                <span>{jumpLabel}</span>
                {state === "unseen" && <span className="limo-chat-new-output">{unseenLabel}</span>}
              </Button>
            )}
          </div>
        ) : (
          emptyState
        )}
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
