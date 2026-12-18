import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  CollaborationStream,
  ConversationHistory,
  FollowUpQuestions,
  MessageActions,
  MessageBranches,
  ResponseComparison,
  ResponseFeedback,
  StreamingMarkdown,
  TextSelectionActions,
} from "../src/ai/conversation.js"

describe("Conversation patterns", () => {
  it("filters conversation history and delegates opening the correct conversation", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    render(
      <ConversationHistory
        currentId="brief"
        items={[
          { id: "brief", title: "Design brief", detail: "Today" },
          { id: "release", title: "Release planning", detail: "Yesterday" },
        ]}
        onSelect={select}
      />,
    )
    expect(screen.getByRole("button", { name: "Design brief" })).toHaveAttribute("aria-current", "true")
    await user.type(screen.getByRole("searchbox", { name: "Search conversations" }), "release")
    expect(screen.queryByRole("button", { name: "Design brief" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Release planning" }))
    expect(select).toHaveBeenCalledExactlyOnceWith("release")
  })

  it("runs explicit message copy, edit and retry actions", async () => {
    const user = userEvent.setup()
    const copy = vi.fn(async () => {})
    const edit = vi.fn()
    const retry = vi.fn()
    render(<MessageActions copyText="Summary" copy={copy} onEdit={edit} onRetry={retry} />)
    await user.click(screen.getByRole("button", { name: "Copy" }))
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(copy).toHaveBeenCalledExactlyOnceWith("Summary")
    expect(edit).toHaveBeenCalledOnce()
    expect(retry).toHaveBeenCalledOnce()
  })

  it("moves to adjacent branches without wrapping past the first or final branch", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <MessageBranches
        branches={[
          { id: "first", content: "The first reply" },
          { id: "second", content: "The expanded reply" },
        ]}
        onValueChange={change}
      />,
    )
    expect(screen.getByRole("button", { name: "Previous branch" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Next branch" }))
    expect(screen.getByText("The expanded reply")).toBeVisible()
    expect(change).toHaveBeenCalledExactlyOnceWith("second")
    expect(screen.getByRole("button", { name: "Next branch" })).toBeDisabled()
  })

  it("renders safe streamed blocks, keeps an existing heading and rejects active or disguised URLs", () => {
    const raw =
      "## Notes\n\n[Safe](https://example.com/) [Bad](javascript:alert) [Mask](java\tscript:alert)\n\n<img src=x onerror=alert(1)>\n\n```js\nconst tally = 1"
    const { container, rerender } = render(<StreamingMarkdown markdown={raw} streaming />)
    const heading = screen.getByRole("heading", { name: "Notes" })
    expect(heading).toBeVisible()
    expect(screen.getByRole("link", { name: "Safe" })).toHaveAttribute("href", "https://example.com/")
    expect(screen.queryByRole("link", { name: "Bad" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Mask" })).not.toBeInTheDocument()
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector("pre")).toHaveTextContent("const tally = 1")
    rerender(<StreamingMarkdown markdown={raw + "\n```\n\n- **Done**\n- Remaining"} />)
    expect(screen.getByRole("heading", { name: "Notes" })).toBe(heading)
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2)
    expect(container.querySelector("strong")).toHaveTextContent("Done")
  })

  it("passes the selected follow-up question and collects an explicit feedback note", async () => {
    const user = userEvent.setup()
    const ask = vi.fn()
    const feedback = vi.fn()
    const detail = vi.fn()
    render(
      <>
        <FollowUpQuestions
          questions={[{ id: "sources", question: "Which sources did you use?" }]}
          onAsk={ask}
        />
        <ResponseFeedback onValueChange={feedback} onDetailSubmit={detail} />
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Which sources did you use?" }))
    expect(ask).toHaveBeenCalledExactlyOnceWith("Which sources did you use?", "sources")
    await user.click(screen.getByRole("button", { name: "Not helpful" }))
    expect(feedback).toHaveBeenCalledExactlyOnceWith("negative")
    await user.type(screen.getByRole("textbox", { name: "What could be better?" }), "Needs sources.")
    await user.click(screen.getByRole("button", { name: "Send feedback" }))
    expect(detail).toHaveBeenCalledExactlyOnceWith("Needs sources.")
  })

  it("exposes independent responses and delegates choosing the preferred one", async () => {
    const user = userEvent.setup()
    const choose = vi.fn()
    render(
      <ResponseComparison
        value="quick"
        onValueChange={choose}
        variants={[
          { id: "quick", label: "Quick reply", content: "Two bullet points" },
          { id: "deep", label: "Detailed reply", content: "Three paragraphs" },
        ]}
      />,
    )
    expect(screen.getByText("Three paragraphs")).toBeVisible()
    expect(screen.getByRole("radio", { name: "Quick reply" })).toBeChecked()
    await user.click(screen.getByRole("radio", { name: "Detailed reply" }))
    expect(choose).toHaveBeenCalledExactlyOnceWith("deep")
  })

  it("shows author, handoff recipient and event content in the collaboration log", () => {
    render(
      <CollaborationStream
        events={[
          {
            id: "sent",
            author: "Mila",
            recipient: "Researcher",
            kind: "Handoff",
            content: "Verify the sources.",
          },
        ]}
      />,
    )
    const log = screen.getByRole("log", { name: "Collaboration activity" })
    expect(log).toHaveTextContent("Mila")
    expect(log).toHaveTextContent("Researcher")
    expect(log).toHaveTextContent("Handoff")
    expect(log).toHaveTextContent("Verify the sources.")
  })

  it("opens actions for a selection inside its content and dismisses them on Escape", () => {
    const quote = vi.fn()
    render(
      <TextSelectionActions actions={[{ id: "quote", label: "Quote", onSelect: quote }]}>
        <p>Select these words</p>
      </TextSelectionActions>,
    )
    const content = screen.getByText("Select these words")
    const range = document.createRange()
    range.setStart(content.firstChild!, 0)
    range.setEnd(content.firstChild!, 6)
    Object.defineProperty(range, "getBoundingClientRect", {
      value: () => ({ x: 80, y: 100, top: 100, right: 130, bottom: 116, left: 80, width: 50, height: 16 }),
    })
    const selection = window.getSelection()!
    act(() => {
      selection.removeAllRanges()
      selection.addRange(range)
      fireEvent(document, new Event("selectionchange"))
    })
    expect(screen.getByRole("group", { name: "Selection actions" })).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "Quote" }))
    expect(quote).toHaveBeenCalledExactlyOnceWith("Select")
    selection.addRange(range)
    fireEvent(document, new Event("selectionchange"))
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("group", { name: "Selection actions" })).not.toBeInTheDocument()
  })
})
