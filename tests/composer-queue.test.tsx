import { useState } from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AIChat, ChatComposer, LimoLocaleProvider, type QueuedFollowUp } from "../src"

const queued = (id: string, text: string): QueuedFollowUp => ({ id, text })

function ControlledComposer({
  loading = true,
  initial = [] as QueuedFollowUp[],
  onSend = vi.fn(),
  onSteerQueued = vi.fn(),
}: {
  loading?: boolean
  initial?: QueuedFollowUp[]
  onSend?: (message: string, files: readonly File[]) => void
  onSteerQueued?: (id: string) => void
}) {
  const [items, setItems] = useState(initial)
  const [autoSendNext, setAutoSendNext] = useState(false)
  return (
    <ChatComposer
      loading={loading}
      onStop={vi.fn()}
      onSend={onSend}
      queuedMessages={items}
      autoSendNext={autoSendNext}
      onAutoSendNextChange={setAutoSendNext}
      onQueueMessage={(text) => setItems((current) => [...current, { id: `q-${current.length + 1}`, text }])}
      onSteerQueued={(id) => {
        onSteerQueued(id)
        setItems((current) => current.filter((item) => item.id !== id))
      }}
      onEditQueued={(id) => setItems((current) => current.filter((item) => item.id !== id))}
      onRemoveQueued={(id) => setItems((current) => current.filter((item) => item.id !== id))}
    />
  )
}

describe("queued follow-ups", () => {
  it("keeps Enter from sending or showing a queue while loading unless queue props are provided", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    render(<ChatComposer loading onStop={vi.fn()} defaultValue="Keep me" onSend={send} />)
    const input = screen.getByRole("textbox")
    await user.type(input, "{Enter}")
    expect(send).not.toHaveBeenCalled()
    expect(input).toHaveValue("Keep me")
    expect(screen.queryByRole("list", { name: "Queued follow-ups" })).toBeNull()
    expect(screen.getByRole("button", { name: "Stop response" })).toBeVisible()
  })

  it("queues a non-empty IME-safe Enter while loading and leaves Shift+Enter as a newline", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    const queue = vi.fn()
    render(<ChatComposer loading onStop={vi.fn()} onSend={send} onQueueMessage={queue} />)
    const input = screen.getByRole("textbox")
    await user.type(input, "First follow-up")
    fireEvent.keyDown(input, { key: "Enter", isComposing: true })
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 })
    expect(queue).not.toHaveBeenCalled()
    await user.type(input, "{Shift>}{Enter}{/Shift}still drafting")
    expect(input).toHaveValue("First follow-up\nstill drafting")
    await user.keyboard("{Enter}")
    expect(send).not.toHaveBeenCalled()
    expect(queue).toHaveBeenCalledExactlyOnceWith("First follow-up\nstill drafting")
    expect(input).toHaveValue("")
    expect(screen.getByRole("status")).toHaveTextContent("1 follow-up queued")
  })

  it("renders Steer, Edit and Remove for each queued item and restores focus after remove and steer", async () => {
    const user = userEvent.setup()
    const steer = vi.fn()
    render(
      <ControlledComposer
        onSteerQueued={steer}
        initial={[queued("a", "Tighten the citations"), queued("b", "Compare both drafts"), queued("c", "List remaining risks")]}
      />,
    )
    const list = screen.getByRole("list", { name: "Queued follow-ups" })
    const items = within(list).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent("Tighten the citations")
    await user.click(screen.getByRole("button", { name: "Remove follow-up: Compare both drafts" }))
    expect(steer).not.toHaveBeenCalled()
    expect(within(list).getAllByRole("listitem")).toHaveLength(2)
    expect(screen.getByRole("listitem", { name: "List remaining risks" })).toHaveFocus()
    await user.click(screen.getByRole("button", { name: "Steer now: Tighten the citations" }))
    expect(steer).toHaveBeenCalledExactlyOnceWith("a")
    expect(screen.getByRole("listitem", { name: "List remaining risks" })).toHaveFocus()
    await user.click(screen.getByRole("button", { name: "Remove follow-up: List remaining risks" }))
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus()
    expect(screen.queryByRole("list", { name: "Queued follow-ups" })).toBeNull()
    expect(document.activeElement).not.toBe(document.body)
  })

  it("moves a queued prompt back into the composer on Edit and focuses the textarea", async () => {
    const user = userEvent.setup()
    render(<ControlledComposer initial={[queued("keep", "Rewrite the abstract")]} />)
    await user.click(screen.getByRole("button", { name: "Edit follow-up: Rewrite the abstract" }))
    const input = screen.getByRole("textbox", { name: "Message" })
    expect(input).toHaveValue("Rewrite the abstract")
    expect(input).toHaveFocus()
    expect(screen.queryByRole("list", { name: "Queued follow-ups" })).toBeNull()
  })

  it("moves focus from an empty textarea into the queue with ArrowUp and returns with Escape", async () => {
    const user = userEvent.setup()
    render(
      <ChatComposer
        loading
        onStop={vi.fn()}
        onSend={vi.fn()}
        queuedMessages={[queued("one", "Ask for sources"), queued("two", "Add a timeline")]}
        onQueueMessage={vi.fn()}
        onRemoveQueued={vi.fn()}
      />,
    )
    const input = screen.getByRole("textbox")
    input.focus()
    await user.keyboard("{ArrowUp}")
    expect(screen.getByRole("listitem", { name: "Add a timeline" })).toHaveFocus()
    await user.keyboard("{ArrowUp}")
    expect(screen.getByRole("listitem", { name: "Ask for sources" })).toHaveFocus()
    await user.keyboard("{Escape}")
    expect(input).toHaveFocus()
  })

  it("auto-sends the next queued prompt when loading ends and the host enables the toggle", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    const { rerender } = render(
      <ChatComposer
        loading
        onStop={vi.fn()}
        onSend={send}
        queuedMessages={[queued("next", "Then summarize decisions")]}
        autoSendNext
        onRemoveQueued={vi.fn()}
      />,
    )
    expect(send).not.toHaveBeenCalled()
    rerender(
      <ChatComposer
        loading={false}
        onStop={vi.fn()}
        onSend={send}
        queuedMessages={[queued("next", "Then summarize decisions")]}
        autoSendNext
        onRemoveQueued={vi.fn()}
      />,
    )
    expect(send).toHaveBeenCalledExactlyOnceWith("Then summarize decisions", [])
    await user.click(screen.getByRole("switch", { name: "Auto-send next" }))
  })

  it("auto-sends from an uncontrolled queue after loading completes", async () => {
    const send = vi.fn()
    const { rerender } = render(
      <ChatComposer
        loading
        defaultAutoSendNext
        defaultQueuedMessages={[queued("n", "Ship the recap")]}
        onSend={send}
        onStop={vi.fn()}
      />,
    )
    rerender(
      <ChatComposer
        loading={false}
        defaultAutoSendNext
        defaultQueuedMessages={[queued("n", "Ship the recap")]}
        onSend={send}
        onStop={vi.fn()}
      />,
    )
    expect(send).toHaveBeenCalledExactlyOnceWith("Ship the recap", [])
    expect(screen.queryByRole("list", { name: "Queued follow-ups" })).toBeNull()
  })

  it("keeps retry and a disabled composer intact beside a running queue", async () => {
    const retry = vi.fn()
    render(
      <AIChat
        loading
        disabled
        onStop={vi.fn()}
        onRetry={retry}
        error="The local preview failed"
        messages={[{ id: "a", role: "assistant", content: "Partial answer" }]}
        onSend={vi.fn()}
        queuedMessages={[queued("follow", "Retry with a shorter ask")]}
      />,
    )
    expect(screen.getByRole("alert")).toHaveTextContent("The local preview failed")
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(retry).toHaveBeenCalledOnce()
    expect(screen.getByRole("textbox")).toBeDisabled()
    expect(screen.getByRole("button", { name: "Steer now: Retry with a shorter ask" })).toBeDisabled()
  })

  it("localizes queue controls without translating queued text", () => {
    render(
      <LimoLocaleProvider locale="zh-CN">
        <ChatComposer
          loading
          onStop={vi.fn()}
          onSend={vi.fn()}
          queuedMessages={[queued("keep", "Keep this English prompt")]}
        />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("list", { name: "排队的后续消息" })).toBeVisible()
    expect(screen.getByText("Keep this English prompt")).toBeVisible()
    expect(screen.getByRole("button", { name: "立即引导：Keep this English prompt" })).toBeVisible()
    expect(screen.getByRole("switch", { name: "自动发送下一条" })).toBeVisible()
    expect(screen.getByRole("status")).toHaveTextContent("1 条后续消息已排队")
  })

  it("drops queue travel under reduced motion", () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      media: query,
      matches: query.includes("prefers-reduced-motion"),
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => true,
    })) as typeof window.matchMedia
    render(
      <ChatComposer
        loading
        onStop={vi.fn()}
        onSend={vi.fn()}
        queuedMessages={[queued("a", "Skip the slide")]}
      />,
    )
    expect(screen.getByRole("list", { name: "Queued follow-ups" })).toHaveAttribute("data-limo-motion", "reduce")
    window.matchMedia = original
  })
})
