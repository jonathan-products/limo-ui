import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  ToolApproval,
  type ToolApprovalAction,
  type ToolApprovalOutcome,
  type ToolApprovalRequest,
} from "@limo-ui/react"

const request = {
  id: "archive-17",
  tool: "Archive experiment",
  summary: "Move an experiment from the active list to the research archive.",
  risk: "medium",
  details: <p>Experiment 17 remains available to workspace members.</p>,
} satisfies ToolApprovalRequest

describe("ToolApproval", () => {
  it("presents the request and lets keyboard users inspect its scope and reject it", async () => {
    const user = userEvent.setup()
    const onDecision = vi.fn()
    render(<ToolApproval request={request} onDecision={onDecision} />)
    expect(screen.getByRole("region", { name: "Archive experiment" })).toBeVisible()
    expect(screen.getByText("Medium risk")).toBeVisible()
    expect(screen.getByText(request.summary)).toBeVisible()

    await user.tab()
    expect(screen.getByText("Review details")).toHaveFocus()
    await user.click(screen.getByText("Review details"))
    expect(screen.getByText("Experiment 17 remains available to workspace members.")).toBeVisible()
    await user.tab()
    expect(screen.getByRole("button", { name: "Reject" })).toHaveFocus()
    await user.keyboard("{Enter}")

    expect(onDecision).toHaveBeenCalledWith({
      requestId: "archive-17",
      decision: "reject",
      signal: expect.any(AbortSignal),
    })
    expect(screen.getByRole("status")).toHaveTextContent("Request rejected")
    expect(screen.getByText("Archive experiment")).toHaveFocus()
  })

  it("keeps decisions single-flight even when both actions are activated quickly", async () => {
    let finish!: () => void
    const decision = new Promise<void>((resolve) => {
      finish = resolve
    })
    const onDecision = vi.fn(() => decision)
    render(<ToolApproval request={request} onDecision={onDecision} />)
    const approve = screen.getByRole("button", { name: "Approve" })
    const reject = screen.getByRole("button", { name: "Reject" })

    act(() => {
      approve.click()
      reject.click()
      approve.click()
    })
    expect(onDecision).toHaveBeenCalledOnce()
    expect(reject).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("status")).toHaveTextContent("Submitting approval…")

    await act(async () => finish())
    expect(screen.getByRole("status")).toHaveTextContent("Request approved")
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull()
  })

  it("shows a safe error for a rejected promise and displays a host error on retry", async () => {
    const user = userEvent.setup()
    const onDecision = vi
      .fn<() => Promise<ToolApprovalOutcome>>()
      .mockRejectedValueOnce(new Error("Sensitive exception text"))
      .mockResolvedValueOnce({ error: "The review service is offline." })
      .mockResolvedValueOnce(undefined)
    render(<ToolApproval request={request} onDecision={onDecision} />)
    const approve = screen.getByRole("button", { name: "Approve" })

    await user.click(approve)
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to submit the decision. Try again.")
    expect(screen.queryByText("Sensitive exception text")).not.toBeInTheDocument()
    expect(approve).toHaveFocus()

    await user.click(approve)
    expect(screen.getByRole("alert")).toHaveTextContent("The review service is offline.")
    await user.click(approve)
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent("Request approved")
  })

  it("aborts stale work when a different request takes its place", async () => {
    let finish!: () => void
    const decision = new Promise<void>((resolve) => {
      finish = resolve
    })
    const onDecision = vi.fn((_action: ToolApprovalAction) => decision)
    const { rerender } = render(<ToolApproval request={request} onDecision={onDecision} />)
    fireEvent.click(screen.getByRole("button", { name: "Approve" }))
    const signal = onDecision.mock.calls[0][0].signal

    rerender(<ToolApproval request={{ ...request, id: "archive-18" }} onDecision={onDecision} />)
    expect(signal.aborted).toBe(true)
    await act(async () => finish())
    expect(screen.getByRole("status")).toHaveTextContent("Awaiting decision")
    expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled()
  })

  it("lets a decision from the host take precedence over a pending result", async () => {
    let finish!: () => void
    const decision = new Promise<void>((resolve) => {
      finish = resolve
    })
    const onDecision = vi.fn((_action: ToolApprovalAction) => decision)
    const card = (resolvedDecision?: "reject") => (
      <>
        <ToolApproval request={request} onDecision={onDecision} resolvedDecision={resolvedDecision} />
        <button>Next request</button>
      </>
    )
    const { rerender } = render(card())
    fireEvent.click(screen.getByRole("button", { name: "Approve" }))
    const next = screen.getByRole("button", { name: "Next request" })
    next.focus()
    rerender(card("reject"))

    expect(onDecision.mock.calls[0][0].signal.aborted).toBe(true)
    expect(next).toHaveFocus()
    await act(async () => finish())
    expect(screen.getByRole("status")).toHaveTextContent("Request rejected")
    expect(next).toHaveFocus()
    rerender(card())
    expect(screen.getByRole("status")).toHaveTextContent("Request rejected")
  })

  it("keeps focus in the review when a decision from the host replaces the focused action", async () => {
    const user = userEvent.setup()
    const onDecision = vi.fn(() => new Promise<void>(() => {}))
    const props = { request, onDecision }
    const { rerender } = render(<ToolApproval {...props} />)
    const approve = screen.getByRole("button", { name: "Approve" })
    approve.focus()
    await user.keyboard("{Enter}")
    expect(approve).toHaveFocus()
    expect(screen.getByRole("status")).toHaveTextContent("Submitting approval…")

    rerender(<ToolApproval {...props} resolvedDecision="approve" />)
    expect(screen.getByRole("heading", { name: request.tool })).toHaveFocus()
    expect(screen.getByRole("status")).toHaveTextContent("Request approved")
  })

  it("supports disabled actions and a read-only decision from the host", () => {
    const onDecision = vi.fn()
    const props = { request: { id: "mail-17", tool: "Send message", risk: "high" as const }, onDecision }
    const { rerender } = render(<ToolApproval {...props} disabled />)
    expect(screen.getByText("High risk")).toBeVisible()
    expect(screen.queryByText("Review details")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Approve" }))
    expect(onDecision).not.toHaveBeenCalled()
    rerender(<ToolApproval {...props} resolvedDecision="reject" />)
    expect(screen.getByRole("status")).toHaveTextContent("Request rejected")
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument()
  })
})
