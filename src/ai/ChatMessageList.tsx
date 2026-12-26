"use client"

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { ArrowDown } from "lucide-react"
import { clsx } from "clsx"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import type { ChatMessage } from "./chat.js"
import { useChatTail } from "./useChatTail.js"

const en = {
  conversation: "Conversation",
  jump: "Jump to latest",
  unseen: "New output",
  user: "user",
  assistant: "assistant",
  system: "system",
  thinking: "Thinking…",
  separator: ": ",
  listSeparator: ", ",
}
const messagesByLocale = {
  en,
  "zh-CN": {
    conversation: "对话",
    jump: "跳至最新消息",
    unseen: "有新内容",
    user: "用户",
    assistant: "助手",
    system: "系统",
    thinking: "正在思考…",
    separator: "：",
    listSeparator: "，",
  },
} satisfies Record<LimoLocale, typeof en>

export interface ChatMessageListProps {
  /** Supply stable, unique ids in chronological order, oldest first. */
  messages: readonly ChatMessage[]
  /** Window longer conversations in supporting browsers. Defaults to true. */
  virtualized?: boolean
  loading?: boolean
  emptyState?: ReactNode
  conversationLabel?: string
  showScrollToBottom?: boolean
  scrollToBottomLabel?: string
  newOutputLabel?: string
  className?: string
}

export interface ChatMessageListHandle {
  /** Reveal and focus a loaded message. Unknown ids leave the reader in place. */
  scrollToMessage(id: string): boolean
  scrollToLatest(): void
}

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect
const subscribe = () => () => {}
const supportsMeasurement = () => typeof window.ResizeObserver === "function"
const serverSnapshot = () => false
const overscan = 4
const estimate = 80

// Prefix offsets include the inter-message space. A scroll only looks up the window,
// while prepends and height changes rebuild offsets using stable message identities.
function indexMessages(messages: readonly ChatMessage[], sizes: ReadonlyMap<string, number>) {
  const indices = new Map<string, number>()
  const positions = [0]
  messages.forEach(({ id }, i) => {
    indices.set(id, i)
    positions.push(positions[i] + (sizes.get(id) ?? estimate))
  })
  return { indices, positions }
}

function rowAt(positions: readonly number[], top: number) {
  let lo = 0
  let hi = positions.length - 1
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (positions[mid] <= top) lo = mid
    else hi = mid
  }
  return lo
}

function useWindow(
  messages: readonly ChatMessage[],
  enabled: boolean,
  tail: ReturnType<typeof useChatTail>,
) {
  const { log, content, mode } = tail
  const canMeasure = useSyncExternalStore(subscribe, supportsMeasurement, serverSnapshot)
  const active = enabled && canMeasure && messages.length > 0
  const [sizes, setSizes] = useState<ReadonlyMap<string, number>>(() => new Map())
  const [height, setHeight] = useState(400)
  const [anchor, setAnchor] = useState<{ id: string; index: number } | null>(null)
  const within = useRef(0)
  const previousWindow = useRef(active)
  const [focused, setFocused] = useState<string | null>(null)
  const [request, setRequest] = useState<{ id: string } | null>(null)
  const { indices, positions } = useMemo(() => indexMessages(messages, sizes), [messages, sizes])
  const total = positions[messages.length]
  // A controlled edit may remove the reader's row. Keep its successor at the
  // same ordinal instead of mounting the tail above an empty viewport.
  const current =
    !anchor || !messages.length
      ? undefined
      : (indices.get(anchor.id) ?? Math.min(anchor.index, messages.length - 1))
  const first = current ?? rowAt(positions, total - height)
  const start = Math.max(0, first - overscan)
  const end = Math.min(
    messages.length,
    rowAt(positions, (positions[first + 1] ?? 0) + height) + overscan + 1,
  )
  const keep = focused === null ? undefined : indices.get(focused)

  // Keep focus and the live output mounted even when the reader is many pages away.
  const rows = useMemo(() => {
    if (!active || messages.length <= 24) return messages.map((_, i) => i)
    const visible = new Set(Array.from({ length: end - start }, (_, i) => start + i))
    if (keep !== undefined) visible.add(keep)
    visible.add(messages.length - 1)
    return [...visible].sort((a, b) => a - b)
  }, [active, messages, start, end, keep])

  useClientLayoutEffect(() => {
    const viewport = log.current
    const list = content.current
    if (!active || !viewport || !list) return
    const nodes = Array.from(list.children).filter((el): el is HTMLElement =>
      el.hasAttribute("data-message-id"),
    )
    const measure = () => {
      if (!viewport.clientHeight) return
      setHeight(viewport.clientHeight)
      const measured = nodes.map((el) => {
        const margin = parseFloat(getComputedStyle(el).marginBottom) || 0
        return [el.dataset.messageId!, el.getBoundingClientRect().height + margin] as const
      })
      setSizes((previous) => {
        if (!measured.some(([id, size]) => size > 0 && previous.get(id) !== size)) return previous
        const next = new Map(previous)
        for (const [id, size] of measured) if (size > 0) next.set(id, size)
        for (const id of previous.keys()) if (!indices.has(id)) next.delete(id)
        return next
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [active, rows, log, content, indices])

  useClientLayoutEffect(() => {
    const viewport = log.current
    if (!viewport) return
    if (focused !== null && !indices.has(focused)) {
      setFocused(null)
      if (viewport.ownerDocument.activeElement === viewport.ownerDocument.body) {
        viewport.focus({ preventScroll: true })
      }
    }
    if (request) {
      const target = Array.from(content.current?.children ?? []).find(
        (node) => node.getAttribute("data-message-id") === request.id,
      )
      setRequest(null)
      if (target instanceof HTMLElement) {
        viewport.scrollTop +=
          target.getBoundingClientRect().top -
          viewport.getBoundingClientRect().top -
          (parseFloat(getComputedStyle(viewport).paddingTop) || 0)
        target.focus({ preventScroll: true })
        if (viewport.clientHeight) tail.onScroll()
      }
    }
    const switchingOff = previousWindow.current && !active
    previousWindow.current = active
    if (switchingOff && current !== undefined && mode.current !== "pinned") {
      const list = content.current
      const row = list?.children[current]
      if (list && row instanceof HTMLElement) {
        viewport.scrollTop = row.offsetTop - list.offsetTop + within.current
      }
    }
    if (!active || !viewport.clientHeight) return
    if (mode.current === "pinned") {
      setAnchor(null)
      const target = Math.max(0, viewport.scrollHeight - viewport.clientHeight)
      if (Math.abs(viewport.scrollTop - target) > 0.5) viewport.scrollTop = target
    } else if (current !== undefined) {
      const id = messages[current].id
      if (anchor?.id !== id) within.current = 0
      if (anchor?.id !== id || anchor.index !== current) setAnchor({ id, index: current })
      const target = positions[current] + within.current
      if (Math.abs(viewport.scrollTop - target) > 0.5) viewport.scrollTop = target
    } else {
      const index = rowAt(positions, viewport.scrollTop)
      within.current = viewport.scrollTop - positions[index]
      setAnchor({ id: messages[index].id, index })
    }
  }, [
    active,
    current,
    positions,
    log,
    content,
    mode,
    request,
    tail.onScroll,
    tail.state,
    height,
    focused,
    indices,
    anchor,
    messages,
  ])

  function onScroll() {
    tail.onScroll()
    const viewport = log.current
    if (!viewport) return
    if (mode.current === "pinned") return setAnchor(null)
    if (!active) {
      const list = content.current
      if (!list || !list.children.length || !canMeasure) return
      // Keep one logical reading line even before a host enables windowing.
      let lo = 0
      let hi = list.children.length
      const top = (i: number) => (list.children[i] as HTMLElement).offsetTop - list.offsetTop
      while (lo + 1 < hi) {
        const mid = Math.floor((lo + hi) / 2)
        if (top(mid) <= viewport.scrollTop) lo = mid
        else hi = mid
      }
      within.current = viewport.scrollTop - top(lo)
      if (anchor?.index !== lo) setAnchor({ id: messages[lo].id, index: lo })
      return
    }
    const index = rowAt(positions, viewport.scrollTop)
    within.current = viewport.scrollTop - positions[index]
    if (anchor?.index !== index) setAnchor({ id: messages[index].id, index })
  }

  function scrollToMessage(id: string) {
    const index = indices.get(id)
    if (index === undefined) return false
    tail.noteScrollIntent()
    within.current = 0
    setAnchor({ id, index })
    setRequest({ id })
    return true
  }

  function scrollToLatest() {
    setAnchor(null)
    setRequest(null)
    log.current?.focus({ preventScroll: true })
    if (active) tail.pin()
    else tail.jump()
  }

  return {
    active,
    rows,
    positions,
    request,
    focused,
    onScroll,
    setFocused,
    scrollToMessage,
    scrollToLatest,
  }
}

export const ChatMessageList = forwardRef<ChatMessageListHandle, ChatMessageListProps>(
  function ChatMessageList(
    {
      messages,
      virtualized = true,
      loading = false,
      emptyState,
      conversationLabel,
      showScrollToBottom = true,
      scrollToBottomLabel,
      newOutputLabel,
      className,
    },
    ref,
  ) {
    const { locale } = useLimoLocale()
    const copy = messagesByLocale[locale]
    const jumpLabel = scrollToBottomLabel ?? copy.jump
    const unseenLabel = newOutputLabel ?? copy.unseen
    const visible = messages.length > 0 || loading
    const tail = useChatTail(messages, loading, visible)
    const { log, content, setControl, state, noteScrollIntent } = tail
    const {
      active,
      rows,
      positions,
      request,
      focused,
      onScroll,
      setFocused,
      scrollToMessage,
      scrollToLatest,
    } = useWindow(messages, virtualized, tail)
    useImperativeHandle(ref, () => ({ scrollToMessage, scrollToLatest }))
    const clipped = rows.length < messages.length
    const latest = messages.at(-1)
    const previousId = useRef(latest?.id)
    const [notice, setNotice] = useState<string | null>(null)
    useEffect(() => {
      const before = previousId.current
      previousId.current = latest?.id
      if (!clipped || state !== "pinned" || !latest || latest.role === "user") {
        setNotice(null)
      } else if (latest.id !== before && messages.some(({ id }) => id === before)) {
        setNotice(latest.id)
      }
    }, [clipped, state, latest, messages])
    if (!visible) return <>{emptyState}</>

    return (
      <div className={clsx("limo-chat-viewport", className)}>
        <div
          className="limo-chat-log"
          data-windowed={active || undefined}
          role="log"
          aria-live={clipped ? "off" : undefined}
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
              // Window measurements can interrupt a browser's animated Home / End.
              // Resolve the actual boundary in this key event, using the live viewport.
              if (active && (event.key === "Home" || event.key === "End") && !event.shiftKey) {
                event.preventDefault()
                if (event.key === "End") scrollToLatest()
                else {
                  event.currentTarget.scrollTop = 0
                  onScroll()
                }
              }
            }
          }}
        >
          <div className="limo-chat-messages" ref={content}>
            {rows.map((index, i) => {
              const message = messages[index]
              const previous = i ? rows[i - 1] + 1 : 0
              const space = positions[index] - positions[previous]
              return (
                <div
                  key={message.id}
                  className="limo-message"
                  data-message-id={message.id}
                  data-role={message.role}
                  aria-live={
                    clipped &&
                    state === "pinned" &&
                    index === messages.length - 1 &&
                    message.role !== "user"
                      ? "polite"
                      : undefined
                  }
                  style={space ? { marginBlockStart: space } : undefined}
                  dir={active ? "auto" : undefined}
                  tabIndex={request?.id === message.id || focused === message.id ? -1 : undefined}
                  onFocusCapture={() => setFocused(message.id)}
                  onBlurCapture={() => setFocused(null)}
                >
                  <span className="limo-visually-hidden" data-limo-role-label="" dir="auto">
                    {copy[message.role]}
                    {copy.separator}
                  </span>
                  {message.content}
                </div>
              )
            })}
          </div>
          {loading && (
            <span className="limo-thinking" role="status">
              {copy.thinking}
            </span>
          )}
        </div>
        {clipped && (
          <span role="status" className="limo-visually-hidden">
            {state === "unseen" ? unseenLabel : notice !== null && <span key={notice}>{unseenLabel}</span>}
          </span>
        )}
        {showScrollToBottom && state !== "pinned" && (
          <Button
            size="sm"
            variant="secondary"
            className="limo-chat-jump"
            ref={setControl}
            aria-label={state === "unseen" ? jumpLabel + copy.listSeparator + unseenLabel : jumpLabel}
            onClick={active ? scrollToLatest : tail.jump}
          >
            <ArrowDown size={14} aria-hidden="true" />
            <span>{jumpLabel}</span>
            {state === "unseen" && <span className="limo-chat-new-output">{unseenLabel}</span>}
          </Button>
        )}
      </div>
    )
  },
)
