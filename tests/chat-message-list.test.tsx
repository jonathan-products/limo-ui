import { createRef } from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AIChat, type ChatMessage } from "../src/ai/chat"
import { renderToString } from "react-dom/server"
import { LimoLocaleProvider } from "../src/locale"
import { ChatMessageList, type ChatMessageListHandle } from "../src/ai/ChatMessageList"

const messages: ChatMessage[] = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
  role: "assistant",
  content: "Reply " + index,
}))

describe("ChatMessageList", () => {
  it("bounds mounted content in AIChat and reveals only known targets without resetting a draft", () => {
    const ref = createRef<ChatMessageListHandle>()
    render(
      <AIChat
        virtualized
        messageListRef={ref}
        messages={messages}
        defaultValue="Still typing"
        onSend={vi.fn()}
      />,
    )
    const log = screen.getByRole("log")
    expect(log.querySelectorAll(".limo-message").length).toBeLessThan(30)
    expect(screen.getByText("Reply 999")).toBeVisible()
    expect(screen.queryByText("Reply 51")).toBeNull()
    expect(ref.current!.scrollToMessage("missing")).toBe(false)
    act(() => {
      expect(ref.current!.scrollToMessage("51")).toBe(true)
    })
    expect(screen.getByText("Reply 51").closest("[data-message-id]")).toHaveFocus()
    act(() => ref.current!.scrollToLatest())
    expect(log).toHaveFocus()
    expect(screen.getByRole("textbox")).toHaveValue("Still typing")
  })

  it("leaves all output readable on the server, without measurement and by explicit opt-out", () => {
    const items = messages.slice(0, 40)
    const html = renderToString(<ChatMessageList messages={items} />)
    expect(html).toContain("Reply 0<")
    expect(html).toContain("Reply 39<")
    expect(html).not.toContain("data-windowed")
    const { rerender } = render(<AIChat messages={items} onSend={vi.fn()} />)
    expect(screen.getByRole("log").querySelectorAll(".limo-message")).toHaveLength(40)
    vi.stubGlobal("ResizeObserver", undefined)
    try {
      rerender(<ChatMessageList messages={items} />)
      expect(screen.getByRole("log").querySelectorAll(".limo-message")).toHaveLength(40)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("preserves empty states, localized names and controlled progress", () => {
    const { rerender } = render(<ChatMessageList messages={[]} emptyState="No history" />)
    expect(screen.getByText("No history")).toBeVisible()
    expect(screen.queryByRole("log")).toBeNull()
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <ChatMessageList messages={[]} loading />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("log", { name: "对话" })).toContainElement(screen.getByRole("status"))
    expect(screen.getByRole("status")).toHaveTextContent("正在思考")
  })

  it("keeps a partly read line through prepends, detects streaming output and respects user sends", () => {
    const ref = createRef<ChatMessageListHandle>()
    const { rerender } = render(<ChatMessageList ref={ref} messages={messages} />)
    const log = screen.getByRole("log")
    Object.defineProperties(log, {
      clientHeight: { value: 400 },
      scrollHeight: { value: 80000 },
      scrollTo: {
        value: ({ top }: { top: number }) => {
          log.scrollTop = top
        },
      },
    })
    fireEvent.wheel(log)
    fireEvent.scroll(log, { target: { scrollTop: 1573 } })
    const row = screen.getByText("Reply 19")
    expect(row).toBeVisible()
    const older: ChatMessage[] = [{ id: "old", role: "user", content: "Earlier" }, ...messages]
    rerender(<ChatMessageList ref={ref} messages={older} />)
    expect(log.scrollTop).toBe(1653)
    expect(screen.getByText("Reply 19")).toBe(row)
    expect(screen.getByRole("button")).toHaveAccessibleName("Jump to latest")
    const streaming = [...older.slice(0, -1), { ...older.at(-1)!, content: "Streaming" }]
    rerender(<ChatMessageList ref={ref} messages={streaming} />)
    expect(screen.getByRole("button")).toHaveAccessibleName("Jump to latest, New output")
    expect(log.scrollTop).toBe(1653)
    fireEvent.touchMove(log)
    fireEvent.pointerDown(log)
    fireEvent.keyDown(log, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("button"))
    expect(log.scrollTop).toBe(79600)
    expect(log).toHaveFocus()
    fireEvent.keyDown(log, { key: "Home" })
    expect(log.scrollTop).toBe(0)
    fireEvent.keyDown(log, { key: "End" })
    expect(log.scrollTop).toBe(79600)
    fireEvent.scroll(log, { target: { scrollTop: 2000 } })
    rerender(<ChatMessageList messages={[...streaming, { id: "send", role: "user", content: "Send" }]} />)
    expect(screen.queryByRole("button")).toBeNull()
    expect(screen.getByText("Send")).toBeVisible()
  })
})

it("keeps the following message visible when the owner removes a focused reference", () => {
  const ref = createRef<ChatMessageListHandle>()
  const { rerender } = render(<ChatMessageList messages={messages} ref={ref} />)
  const log = screen.getByRole("log")
  Object.defineProperties(log, { clientHeight: { value: 320 }, scrollHeight: { value: 80000 } })
  act(() => {
    ref.current!.scrollToMessage("36")
  })
  expect(screen.getByText("Reply 36").closest("[data-message-id]")).toHaveFocus()
  rerender(<ChatMessageList messages={messages.filter((item) => item.id !== "36")} ref={ref} />)
  expect(screen.getByText("Reply 37")).toBeVisible()
  expect(log).toHaveFocus()
  expect(log.scrollTop).toBe(36 * 80)
})

it("keeps native log announcements when a short list never unmounts earlier messages", () => {
  render(<ChatMessageList messages={messages.slice(0, 4)} />)
  expect(screen.getByRole("log")).not.toHaveAttribute("aria-live", "off")
})

it("preserves a simultaneous stream append while translating and honors a reduced-motion jump", () => {
  const ref = createRef<ChatMessageListHandle>()
  const view = (locale: "en" | "zh-CN", text: string) => (
    <LimoLocaleProvider locale={locale}>
      <ChatMessageList
        ref={ref}
        virtualized={false}
        messages={[{ id: "same", role: "assistant", content: text }]}
      />
    </LimoLocaleProvider>
  )
  const { rerender } = render(view("en", "First"))
  const log = screen.getByRole("log")
  const scrollTo = vi.fn()
  Object.defineProperties(log, {
    clientHeight: { value: 100 },
    scrollHeight: { value: 450 },
    scrollTo: { value: scrollTo },
  })
  log.scrollTop = 350
  rerender(view("en", "First"))
  fireEvent.scroll(log, { target: { scrollTop: 0 } })
  rerender(view("zh-CN", "First + more"))
  expect(screen.getByRole("button")).toHaveAccessibleName("跳至最新消息，有新内容")
  vi.spyOn(window, "matchMedia").mockReturnValue({ ...window.matchMedia(""), matches: true })
  act(() => ref.current!.scrollToLatest())
  expect(scrollTo).toHaveBeenCalledWith({ top: 350, behavior: "instant" })
  expect(log).toHaveFocus()
})

it("aligns the same reading line when windowing is switched off and on", () => {
  const rows = messages.slice(0, 60)
  const { rerender } = render(<ChatMessageList messages={rows} />)
  const log = screen.getByRole("log")
  Object.defineProperties(log, { clientHeight: { value: 160 }, scrollHeight: { value: 4800 } })
  fireEvent.scroll(log, { target: { scrollTop: 813 } })
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
    return Number(this.dataset.messageId ?? 0) * 36
  })
  rerender(<ChatMessageList messages={rows} virtualized={false} />)
  expect(log.scrollTop).toBe(373)
  rerender(<ChatMessageList messages={rows} />)
  expect(log.scrollTop).toBe(813)
})

it("announces new replies at the live tail without announcing old messages on window changes", () => {
  const rows = messages.slice(0, 60)
  const { rerender } = render(<ChatMessageList messages={rows} />)
  const status = screen.getByRole("status")
  expect(status).toBeEmptyDOMElement()
  rerender(<ChatMessageList messages={[...rows, messages[60]]} />)
  expect(status).toHaveTextContent("New output")
  const log = screen.getByRole("log")
  Object.defineProperties(log, { clientHeight: { value: 160 }, scrollHeight: { value: 4800 } })
  fireEvent.scroll(log, { target: { scrollTop: 813 } })
  expect(status).toBeEmptyDOMElement()
  fireEvent.scroll(log, { target: { scrollTop: 100 } })
  expect(status).toBeEmptyDOMElement()
})
