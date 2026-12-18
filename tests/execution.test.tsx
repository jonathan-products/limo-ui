import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  AgentActivityIndicator,
  AgentChangeLedger,
  AgentHandoffCard,
  AgentPlanEditor,
  AgentSteering,
  BackgroundTaskQueue,
  ClarificationRequest,
  RunCheckpoints,
  ToolCallInspector,
} from "../src/ai/execution"

describe("agent execution", () => {
  it("edits and reorders plan steps through explicit host callbacks", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onMove = vi.fn()
    render(
      <AgentPlanEditor
        steps={[
          { id: "a", title: "Draft" },
          { id: "b", title: "Review" },
        ]}
        onEdit={onEdit}
        onMove={onMove}
      />,
    )
    await user.click(screen.getByRole("button", { name: "Edit Draft" }))
    const title = screen.getByRole("textbox", { name: "Step title" })
    await user.clear(title)
    await user.type(title, "  Draft outline  {Enter}")
    expect(onEdit).toHaveBeenCalledWith("a", "Draft outline")
    await user.click(screen.getByRole("button", { name: "Move Review up" }))
    expect(onMove).toHaveBeenCalledWith("b", 0)
  })

  it("inspects inputs and results without rendering user-supplied text as markup", async () => {
    const user = userEvent.setup()
    render(
      <ToolCallInspector
        calls={[
          {
            id: "one",
            name: "Read note",
            status: "completed",
            input: "<script>sample</script>",
            output: "Found one entry",
          },
          { id: "two", name: "Write note", status: "failed", error: "Draft locked" },
        ]}
      />,
    )
    expect(screen.getByText("<script>sample</script>")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Write note/ }))
    expect(screen.getByRole("alert")).toHaveTextContent("Draft locked")
    expect(screen.queryByText("Found one entry")).not.toBeInTheDocument()
  })

  it("requires an answer and supplies the host with the selected option", async () => {
    const onAnswer = vi.fn()
    const user = userEvent.setup()
    render(
      <ClarificationRequest
        question="Choose the intended audience"
        options={[
          { id: "team", label: "Team" },
          { id: "public", label: "Public" },
        ]}
        onAnswer={onAnswer}
      />,
    )
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeDisabled()
    await user.click(screen.getByRole("radio", { name: "Team" }))
    await user.click(screen.getByRole("button", { name: "Submit answer" }))
    expect(onAnswer).toHaveBeenCalledWith({ optionId: "team", note: undefined })
  })

  it("starts each new question without the previous choice or private note", async () => {
    const user = userEvent.setup()
    const props = {
      allowNote: true,
      options: [{ id: "yes", label: "Yes" }],
      onAnswer: vi.fn(),
    }
    const { rerender } = render(<ClarificationRequest {...props} question="Save a draft?" />)
    await user.click(screen.getByRole("radio", { name: "Yes" }))
    await user.type(screen.getByRole("textbox"), "Internal only")
    rerender(<ClarificationRequest {...props} question="Save a draft?" busy />)
    expect(screen.getByRole("textbox")).toHaveValue("Internal only")
    rerender(<ClarificationRequest {...props} question="Share with the team?" />)
    expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked()
    expect(screen.getByRole("textbox")).toHaveValue("")
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeDisabled()
  })

  it("confirms checkpoint restoration and lists dependent changes before rollback", async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    const onUndo = vi.fn()
    render(
      <>
        <RunCheckpoints
          checkpoints={[{ id: "start", title: "Original draft", description: "Before edits" }]}
          onRestore={onRestore}
        />
        <AgentChangeLedger
          changes={[
            { id: "draft", title: "Draft outline" },
            { id: "review", title: "Review outline", dependsOn: ["draft"] },
            { id: "summary", title: "Write summary", dependsOn: ["review"] },
          ]}
          onUndo={onUndo}
        />
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Restore Original draft" }))
    const restore = screen.getByRole("dialog", { name: "Restore Original draft?" })
    await user.click(within(restore).getByRole("button", { name: "Restore checkpoint" }))
    expect(onRestore).toHaveBeenCalledWith("start")
    await user.click(screen.getByRole("button", { name: "Undo Draft outline" }))
    const undo = screen.getByRole("dialog", { name: "Undo Draft outline?" })
    expect(within(undo).getByText("Review outline")).toBeVisible()
    expect(within(undo).getByText("Write summary")).toBeVisible()
    await user.click(within(undo).getByRole("button", { name: "Undo change" }))
    expect(onUndo).toHaveBeenCalledWith("draft", ["review", "summary"])
  })

  it("reports queue actions and decisions for a pending handoff", async () => {
    const user = userEvent.setup()
    const retry = vi.fn()
    const decision = vi.fn()
    render(
      <>
        <BackgroundTaskQueue
          tasks={[{ id: "index", title: "Build index", status: "failed" }]}
          onRetry={retry}
        />
        <AgentHandoffCard
          from="Indexer"
          to="Reviewer"
          title="Check the changes"
          status="pending"
          onDecide={decision}
        />
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Retry Build index" }))
    expect(retry).toHaveBeenCalledWith("index")
    await user.click(screen.getByRole("button", { name: "Accept handoff" }))
    expect(decision).toHaveBeenCalledWith("accept")
  })

  it("announces readable agent activity when status changes", () => {
    const { rerender } = render(<AgentActivityIndicator status="running" label="Indexing notes" />)
    expect(screen.getByRole("status", { name: "Agent activity" })).toHaveTextContent("Indexing notes")
    rerender(<AgentActivityIndicator status="waiting" label="Needs review" />)
    expect(screen.getByRole("status", { name: "Agent activity" })).toHaveTextContent("Waiting")
    expect(screen.getByRole("status", { name: "Agent activity" })).toHaveTextContent("Needs review")
  })

  it("sends a trimmed steering message with the chosen application timing", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    render(<AgentSteering onSubmit={send} />)
    expect(screen.getByRole("button", { name: "Send direction" })).toBeDisabled()
    await user.type(screen.getByRole("textbox", { name: "Direction" }), "  Focus on definitions.  ")
    await user.selectOptions(screen.getByRole("combobox", { name: "Apply" }), "now")
    await user.click(screen.getByRole("button", { name: "Send direction" }))
    expect(send).toHaveBeenCalledWith({ direction: "Focus on definitions.", timing: "now" })
  })
})
