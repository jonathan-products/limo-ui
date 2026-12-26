"use client"

import { useComposerAttachments } from "./ComposerAttachments.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRef, useState, type ClipboardEvent, type ReactNode } from "react"
import { ArrowUp, Plus, Square } from "lucide-react"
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
  /** With allowAttachments, collapse a paste of this many Unicode code points into an editable .txt file. */
  pasteTextThreshold?: number
  /** Call preventDefault() to take ownership of the paste. */
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void
  actions?: ReactNode
  className?: string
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
}: ChatComposerProps) {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  const [draft, setDraft] = useState(defaultValue)
  const picker = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const text = value ?? draft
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
  return (
    <div
      className={clsx("limo-composer", className)}
      onDrop={intake.drop}
      onDragOver={(event) => {
        if (allowAttachments && event.dataTransfer.types.includes("Files")) event.preventDefault()
      }}
    >
      <AdaptiveHeight contentClassName="limo-draft-content">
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
