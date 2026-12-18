"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowUp, Paperclip, Plus, Square, X } from "lucide-react"
import { clsx } from "clsx"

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
  className?: string
}

interface AttachmentProps {
  files: readonly File[]
  disabled?: boolean
  onRemove: (index: number) => void
}

function Attachments({ files, disabled, onRemove }: AttachmentProps) {
  return (
    <div className="limo-files">
      {files.map((file, i) => (
        <button
          type="button"
          key={i}
          disabled={disabled}
          aria-label={"Remove " + file.name}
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
  placeholder = "Ask anything...",
  label = "Message",
  disabled,
  loading,
  onStop,
  allowAttachments,
  accept,
  actions,
  className,
}: ChatComposerProps) {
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
          aria-label={label}
          placeholder={placeholder}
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
                aria-label="Attach files"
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
                aria-label="Add attachment"
                onClick={() => picker.current?.click()}
              >
                <Plus size={18} />
              </button>
            </>
          )}
          {actions}
          {loading && onStop ? (
            <button className="limo-send" type="button" onClick={onStop} aria-label="Stop response">
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              className="limo-send"
              type="button"
              onClick={send}
              aria-label="Send message"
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
  messages: readonly ChatMessage[]
  emptyState?: ReactNode
  error?: ReactNode
  onRetry?: () => void
  conversationLabel?: string
}
export function AIChat({
  messages,
  emptyState,
  error,
  onRetry,
  conversationLabel = "Conversation",
  className,
  ...composer
}: AIChatProps) {
  const log = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)
  useEffect(() => {
    const el = log.current
    if (el && (atBottom.current || messages.at(-1)?.role === "user")) el.scrollTop = el.scrollHeight
  }, [messages, composer.loading])
  return (
    <div className={clsx("limo-chat", className)}>
      <AdaptiveHeight className="limo-history" contentClassName="limo-history-content">
        {!messages.length && !composer.loading ? (
          emptyState
        ) : (
          <div
            className="limo-chat-log"
            role="log"
            aria-label={conversationLabel}
            tabIndex={0}
            ref={log}
            onScroll={(e) => {
              const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
              atBottom.current = scrollHeight - clientHeight - scrollTop < 24
            }}
          >
            {messages.map((message) => (
              <div key={message.id} className="limo-message" data-role={message.role}>
                <span className="limo-visually-hidden">{message.role}: </span>
                {message.content}
              </div>
            ))}
            {composer.loading && (
              <span className="limo-thinking" role="status">
                Thinking…
              </span>
            )}
          </div>
        )}
        {error && (
          <div role="alert" className="limo-chat-error">
            {error}{" "}
            {onRetry && (
              <button type="button" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        )}
      </AdaptiveHeight>
      <ChatComposer {...composer} />
    </div>
  )
}
