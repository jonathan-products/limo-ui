import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ApprovalInbox, type ApprovalInboxRequest } from "@limo-ui/react"
import type { ToolApprovalAction, ToolApprovalOutcome } from "../src/ai/ToolApproval.js"

const requests = [
  {
    id: "brief",
    tool: "Publish brief",
    summary: "Share the research draft",
    requester: "Maya",
    risk: "medium",
  },
  { id: "archive", tool: "Archive exercise", requester: "Jun", risk: "low" },
  { id: "revoke", tool: "Revoke access", requester: "Maya", risk: "high", decision: "reject" },
] as const satisfies readonly ApprovalInboxRequest[]

const queue = () => screen.getByRole("list", { name: "Approval requests" })
const row = (name: string | RegExp) => within(queue()).getByRole("button", { name })
const approve = () => screen.getByRole("button", { name: "Approve" })
const reject = () => screen.getByRole("button", { name: "Reject" })

describe("ApprovalInbox", () => {
  it("filters requests and selects a matching request from the visible list", async () => {
    const user = userEvent.setup()
    render(<ApprovalInbox requests={requests} onDecision={vi.fn()} />)
    expect(screen.getByRole("button", { name: "Pending 2" })).toHaveAttribute("aria-pressed", "true")
    expect(row(/Publish brief/)).toHaveAttribute("aria-pressed", "true")
    await user.click(row(/Archive exercise/))
    expect(screen.getByRole("region", { name: "Archive exercise" })).toBeVisible()

    const search = screen.getByRole("searchbox", { name: "Search approval requests" })
    await user.type(search, "  MAYA ")
    expect(search).toHaveFocus()
    expect(row(/Publish brief/)).toHaveAttribute("aria-pressed", "true")
    expect(within(queue()).queryByRole("button", { name: /Archive exercise/ })).toBeNull()
    await user.click(screen.getByRole("button", { name: "Reviewed 1" }))
    expect(row(/Revoke access.*Rejected/)).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByText("Request rejected")).toBeVisible()
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull()

    await user.click(screen.getByRole("button", { name: "All 3" }))
    expect(within(queue()).getAllByRole("button")).toHaveLength(2)
    await user.clear(search)
    await user.type(search, "unmatched")
    expect(screen.getByText("No matching requests")).toBeVisible()
  })

  it("relocates detail focus when the host resolves a pending request", async () => {
    const user = userEvent.setup()
    const onDecision = vi.fn((_action: ToolApprovalAction) => new Promise<void>(() => {}))
    const { rerender } = render(<ApprovalInbox requests={requests} onDecision={onDecision} />)
    await user.click(approve())
    expect(approve()).toHaveFocus()
    expect(onDecision).toHaveBeenCalledWith({
      requestId: "brief",
      decision: "approve",
      signal: expect.any(AbortSignal),
    })
    await act(async () =>
      rerender(
        <ApprovalInbox
          requests={[{ ...requests[0], decision: "approve" }, requests[1], requests[2]]}
          onDecision={onDecision}
        />,
      ),
    )
    expect(onDecision.mock.calls[0][0].signal.aborted).toBe(true)
    expect(row(/Archive exercise/)).toHaveFocus()
    expect(screen.getByRole("region", { name: "Archive exercise" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Reviewed 2" }))
    expect(row(/Publish brief.*Approved/)).toBeVisible()
  })

  it("leaves search focused during host updates and restores row focus if it is removed", async () => {
    const user = userEvent.setup()
    const onDecision = vi.fn()
    const { rerender } = render(<ApprovalInbox requests={requests} onDecision={onDecision} />)
    const search = screen.getByRole("searchbox")
    await user.click(search)
    await act(async () => rerender(<ApprovalInbox requests={[requests[1]]} onDecision={onDecision} />))
    expect(search).toHaveFocus()
    await user.click(row(/Archive exercise/))
    await act(async () => rerender(<ApprovalInbox requests={[]} onDecision={onDecision} />))
    expect(search).toHaveFocus()
    expect(screen.getByText("No pending requests")).toBeVisible()
  })

  it("reopens a reviewed request if the host returns it to pending", async () => {
    const user = userEvent.setup()
    const onDecision = vi.fn()
    const { rerender } = render(<ApprovalInbox requests={requests} onDecision={onDecision} />)
    await user.click(screen.getByRole("button", { name: "All 3" }))
    await user.click(row(/Revoke access/))
    expect(screen.getByText("Request rejected")).toBeVisible()
    const { decision: _decision, ...reopened } = requests[2]
    await act(async () =>
      rerender(<ApprovalInbox requests={[requests[0], requests[1], reopened]} onDecision={onDecision} />),
    )
    expect(row(/Revoke access.*Pending/)).toHaveAttribute("aria-pressed", "true")
    expect(approve()).toBeEnabled()
    expect(screen.queryByText("Request rejected")).toBeNull()
  })

  it("ignores a late success after the host reviews and reopens a request", async () => {
    const user = userEvent.setup()
    let finishOld!: () => void
    const oldSave = new Promise<void>((resolve) => {
      finishOld = resolve
    })
    const onDecision = vi.fn().mockReturnValueOnce(oldSave).mockResolvedValueOnce(undefined)
    const view = (decision?: "approve") => (
      <ApprovalInbox requests={[{ ...requests[0], decision }, requests[1]]} onDecision={onDecision} />
    )
    const { rerender } = render(view())
    await user.click(approve())
    rerender(view("approve"))
    rerender(view())
    await act(async () => finishOld())
    await user.click(reject())

    expect(onDecision).toHaveBeenCalledTimes(2)
    expect(screen.getByText("Request rejected")).toBeVisible()
  })

  it("allows an in-flight replacement to keep its lock and retry after an older save settles", async () => {
    const user = userEvent.setup()
    let finishOld!: () => void
    let finishReplacement!: (outcome: ToolApprovalOutcome) => void
    const oldSave = new Promise<void>((resolve) => {
      finishOld = resolve
    })
    const replacement = new Promise<ToolApprovalOutcome>((resolve) => {
      finishReplacement = resolve
    })
    const onDecision = vi
      .fn()
      .mockReturnValueOnce(oldSave)
      .mockReturnValueOnce(replacement)
      .mockResolvedValueOnce(undefined)
    const view = (decision?: "approve") => (
      <ApprovalInbox requests={[{ ...requests[0], decision }, requests[1]]} onDecision={onDecision} />
    )
    const { rerender } = render(view())
    await user.click(approve())
    rerender(view("approve"))
    rerender(view())
    await user.click(reject())
    expect(onDecision).toHaveBeenCalledTimes(2)

    await act(async () => finishOld())
    await user.click(row(/Archive exercise/))
    await user.click(row(/Publish brief/))
    await user.click(approve())
    expect(onDecision).toHaveBeenCalledTimes(2)
    expect(screen.getByRole("alert")).toHaveTextContent(
      "A decision for this request is already being saved.",
    )
    await act(async () => finishReplacement({ error: "Please retry." }))
    await user.click(reject())
    expect(onDecision).toHaveBeenCalledTimes(3)
    expect(screen.getByText("Request rejected")).toBeVisible()
  })

  it("prevents duplicate decisions after switching away and back before the host acknowledges a save", async () => {
    const user = userEvent.setup()
    let finish!: (outcome: ToolApprovalOutcome) => void
    const pending = new Promise<ToolApprovalOutcome>((resolve) => {
      finish = resolve
    })
    const onDecision = vi.fn((_action: ToolApprovalAction) => pending)
    const { rerender } = render(<ApprovalInbox requests={requests} onDecision={onDecision} />)
    await user.click(approve())
    await user.click(row(/Archive exercise/))
    expect(onDecision.mock.calls[0][0].signal.aborted).toBe(true)
    await user.click(row(/Publish brief/))
    await user.click(reject())
    expect(onDecision).toHaveBeenCalledOnce()
    expect(screen.getByRole("alert")).toHaveTextContent(
      "A decision for this request is already being saved.",
    )

    await act(async () => finish(undefined))
    expect(screen.getByRole("button", { name: "Pending 2" })).toBeVisible()
    await user.click(approve())
    expect(onDecision).toHaveBeenCalledOnce()
    await act(async () =>
      rerender(
        <ApprovalInbox
          requests={[{ ...requests[0], decision: "reject" }, requests[1], requests[2]]}
          onDecision={onDecision}
        />,
      ),
    )
    await user.click(screen.getByRole("button", { name: "Reviewed 2" }))
    await user.click(row(/Publish brief/))
    expect(screen.getAllByText("Request rejected")).toHaveLength(1)
  })

  it("unlocks a cancelled or failed decision and leaves a different selected request untouched", async () => {
    const user = userEvent.setup()
    let fail!: () => void
    const pending = new Promise<void>((_, reject) => {
      fail = () => reject(new Error("Cancelled"))
    })
    const onDecision = vi
      .fn()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce({ error: "Review service unavailable." })
      .mockResolvedValueOnce(undefined)
    render(<ApprovalInbox requests={requests} onDecision={onDecision} />)
    await user.click(approve())
    await user.click(row(/Archive exercise/))
    await act(async () => fail())
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.getByRole("region", { name: "Archive exercise" })).toBeVisible()
    await user.click(row(/Publish brief/))
    await user.click(reject())
    expect(screen.getByRole("alert")).toHaveTextContent("Review service unavailable.")
    await user.click(reject())
    expect(onDecision).toHaveBeenCalledTimes(3)
    expect(screen.getByText("Request rejected")).toBeVisible()
  })
})
