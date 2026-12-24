import { describe, it, expect, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AIChat, ChatComposer, AITask, AnimatedText, ContextMeter } from "../src/ai/index.js"

describe("Composing messages", () => {
  it("handles keyboard submission, multiline input and IME composition", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    render(<ChatComposer onSend={send} />)
    const input = screen.getByRole("textbox")
    await user.type(input, "  {Enter}Hi{Shift>}{Enter}{/Shift}there ")
    fireEvent.keyDown(input, { key: "Enter", isComposing: true })
    expect(send).not.toHaveBeenCalled()
    await user.keyboard("{Enter}")
    expect(send).toHaveBeenCalledWith("Hi\nthere", [])
    expect(input).toHaveValue("")
  })
  it("provides user-selected files without uploading and allows removal", async () => {
    const user = userEvent.setup(),
      send = vi.fn()
    render(<ChatComposer onSend={send} allowAttachments />)
    const file = new File(["Hi"], "note.txt", { type: "text/plain" })
    const upload = screen.getByLabelText("Attach files")
    await user.click(screen.getByRole("button", { name: "Add attachment" }))
    await user.upload(upload, file)
    await user.click(screen.getByRole("button", { name: "Remove note.txt" }))
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()
    await user.upload(upload, file)
    await user.click(screen.getByRole("button", { name: "Send message" }))
    expect(send).toHaveBeenCalledWith("", [file])
    expect(screen.queryByText("note.txt")).toBeNull()
  })
  it("supports external drafts, actions, disabled and stopping", async () => {
    const send = vi.fn(),
      stop = vi.fn(),
      change = vi.fn()
    const { rerender } = render(
      <ChatComposer value="draft" onValueChange={change} onSend={send} actions={<button>Model</button>} />,
    )
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "message" } })
    expect(change).toHaveBeenCalledWith("message")
    fireEvent.click(screen.getByLabelText("Send message"))
    expect(send).toHaveBeenCalledWith("draft", [])
    rerender(<ChatComposer onSend={send} loading onStop={stop} />)
    fireEvent.click(screen.getByLabelText("Stop response"))
    expect(stop).toHaveBeenCalledOnce()
    rerender(<ChatComposer onSend={send} disabled />)
    expect(screen.getByRole("textbox")).toBeDisabled()
  })
  it("protects pending attachments while disabled and restores focus after removal", async () => {
    const user = userEvent.setup()
    const props = { allowAttachments: true, onSend: vi.fn() }
    const { rerender } = render(<ChatComposer {...props} />)
    await user.upload(screen.getByLabelText("Attach files"), new File(["x"], "notes.txt"))
    rerender(<ChatComposer {...props} disabled />)
    const remove = screen.getByRole("button", { name: "Remove notes.txt" })
    expect(remove).toBeDisabled()
    await user.click(remove)
    expect(remove).toBeInTheDocument()
    rerender(<ChatComposer {...props} />)
    await user.click(remove)
    expect(remove).not.toBeInTheDocument()
    expect(screen.getByRole("textbox")).toHaveFocus()
  })
  it.each(["prepended history", "equivalent JSX"])("ignores %s while reading back", (change) => {
    const reply = { id: "a", role: "assistant" as const, content: <p>Reply</p> }
    const older = { id: "u", role: "user" as const, content: "Prior question" }
    const { rerender } = render(<AIChat messages={[reply]} onSend={vi.fn()} />)
    const log = screen.getByRole("log")
    Object.defineProperties(log, {
      clientHeight: { value: 100 },
      scrollHeight: { value: 500 },
    })
    const messages = log.firstElementChild!
    Object.defineProperty(messages, "scrollHeight", { get: () => messages.childElementCount * 500 })
    log.scrollTop = 400
    rerender(<AIChat messages={[reply]} onSend={vi.fn()} />)
    fireEvent.scroll(log, { target: { scrollTop: 0 } })
    const jump = screen.getByRole("button", { name: "Jump to latest" })
    const next = change === "prepended history" ? [older, reply] : [{ ...reply, content: <p>Reply</p> }]
    rerender(<AIChat messages={next} onSend={vi.fn()} />)
    expect(jump).toHaveAccessibleName("Jump to latest")
    rerender(<AIChat messages={[{ ...reply, content: <p>More!</p> }]} onSend={vi.fn()} />)
    expect(jump).toHaveAccessibleName("Jump to latest, New output")
  })
  it("lets a host hide the jump control while keeping the detached reader and focus", () => {
    const reply = { id: "a", role: "assistant" as const, content: "Reply" }
    const onSend = vi.fn()
    const { rerender } = render(<AIChat messages={[reply]} onSend={onSend} />)
    const log = screen.getByRole("log")
    Object.defineProperties(log, {
      clientHeight: { value: 100 },
      scrollHeight: { value: 500 },
    })
    log.scrollTop = 0
    fireEvent.scroll(log)
    screen.getByRole("button", { name: "Jump to latest" }).focus()
    rerender(<AIChat messages={[reply]} onSend={onSend} showScrollToBottom={false} />)
    expect(screen.queryByRole("button", { name: /Jump to latest/ })).toBeNull()
    expect(log).toHaveFocus()

    const extended = { ...reply, content: "Reply with more detail" }
    rerender(<AIChat messages={[extended]} onSend={onSend} showScrollToBottom={false} />)
    expect(log.scrollTop).toBe(0)
    expect(screen.queryByRole("button", { name: /Jump to latest/ })).toBeNull()
    rerender(<AIChat messages={[extended]} onSend={onSend} scrollToBottomLabel="Newest message" />)
    expect(screen.getByRole("button", { name: "Newest message, New output" })).toBeVisible()
    expect(log).toHaveFocus()
  })
  it("shows a conversation, pending state, retry and literal untrusted text", () => {
    const retry = vi.fn()
    const props = {
      onSend: vi.fn(),
      messages: [
        { id: "u", role: "user" as const, content: "<script/>" },
        { id: "a", role: "assistant" as const, content: "Reply" },
      ],
    }
    const { rerender } = render(<AIChat messages={[]} onSend={vi.fn()} emptyState="Start here" />)
    expect(screen.getByText("Start here")).toBeVisible()
    rerender(<AIChat {...props} loading />)
    expect(screen.getByRole("log")).toHaveTextContent("<script/>")
    expect(screen.getByText("Reply")).toBeVisible()
    rerender(<AIChat {...props} error="Try later" onRetry={retry} />)
    fireEvent.click(screen.getByText("Retry"))
    expect(retry).toHaveBeenCalledOnce()
  })
})

describe("AI display", () => {
  it("announces completion, allows inspecting steps and controlling execution", () => {
    const pause = vi.fn(),
      resume = vi.fn(),
      retry = vi.fn()
    const props = {
      title: "Prepare report",
      steps: [
        { id: "a", label: "Find sources", status: "complete" as const, details: "Four files" },
        { id: "b", label: "Summarize", status: "running" as const },
        { id: "c", label: "Deliver", status: "pending" as const },
      ],
      onPause: pause,
      onResume: resume,
      onRetry: retry,
    }
    const { rerender } = render(<AITask {...props} />)
    expect(screen.getByText("1 of 3")).toBeVisible()
    fireEvent.click(screen.getByText("Find sources"))
    expect(screen.getByText("Four files")).toBeVisible()
    fireEvent.click(screen.getByLabelText("Pause task"))
    expect(pause).toHaveBeenCalledOnce()
    rerender(<AITask {...props} paused />)
    fireEvent.click(screen.getByLabelText("Resume task"))
    expect(resume).toHaveBeenCalledOnce()
    rerender(<AITask {...props} steps={[{ id: "e", label: "Upload failed", status: "error" }]} />)
    fireEvent.click(screen.getByLabelText("Retry task"))
    expect(retry).toHaveBeenCalledOnce()
    rerender(<AITask title="Publish" steps={[]} />)
    expect(screen.getByText("0 of 0")).toBeVisible()
  })
  it("renders host-confirmed pause and lets completion win a pending pause request", () => {
    const pause = vi.fn(), resume = vi.fn(), retry = vi.fn()
    const props = { title: "Report", onPause: pause, onResume: resume, onRetry: retry }
    const running = [{ id: "draft", label: "Draft", status: "running" as const, details: "Saved draft" }]
    const complete = [{ ...running[0], status: "complete" as const }]
    const { rerender } = render(<AITask {...props} steps={running} />)
    fireEvent.click(screen.getByRole("button", { name: "Pause task" }))
    expect(pause).toHaveBeenCalledOnce()
    // A request alone does not change the host-controlled state.
    expect(screen.queryByRole("button", { name: "Resume task" })).not.toBeInTheDocument()
    rerender(<AITask {...props} steps={complete} />)
    expect(screen.getByRole("status")).toHaveTextContent("1 of 1")
    expect(screen.queryByRole("button", { name: "Resume task" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByText("Draft"))
    expect(screen.getByText("Saved draft")).toBeVisible()
    expect(screen.getByRole("button", { name: "Restart task" })).toBeVisible()

    rerender(<AITask {...props} steps={running} paused />)
    expect(screen.getByRole("status")).toHaveTextContent("Paused")
    fireEvent.click(screen.getByRole("button", { name: "Resume task" }))
    expect(resume).toHaveBeenCalledOnce()
    // Even stale paused input cannot make a terminal result resumable.
    rerender(<AITask {...props} steps={complete} paused />)
    expect(screen.getByRole("status")).not.toHaveTextContent("Paused")
    expect(screen.queryByRole("button", { name: "Resume task" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Restart task" })).toBeVisible()
  })
  it("keeps text accessible and supports custom highlight and transitions", () => {
    const { rerender } = render(<AnimatedText text="Built with care" highlight={["care"]} />)
    expect(screen.getByText("care").tagName).toBe("MARK")
    rerender(<AnimatedText text="Hello!" effect="roll" alternate="World" />)
    expect(screen.getByText("World")).toHaveAttribute("aria-hidden", "true")
    rerender(<AnimatedText text="Hello!" effect="blur" />)
    expect(screen.getByText("Hello!", { selector: "[aria-hidden] > span" })).toBeVisible()
  })
  it("clamps usage and handles invalid limits and weights", () => {
    const { rerender } = render(
      <ContextMeter
        segments={[
          { label: "Files", value: 9 },
          { label: "Tools", value: -2 },
        ]}
        max={6}
      />,
    )
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "6")
    expect(screen.getByText("Files")).toBeVisible()
    rerender(<ContextMeter segments={[]} max={0} />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "0")
  })
})
