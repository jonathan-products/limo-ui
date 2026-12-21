import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  ApprovalInbox,
  ToolApproval,
  type ToolApprovalAction,
  type ToolApprovalRequest,
} from "@limo-ui/react"

const editable = {
  id: "brief",
  tool: "Publish brief",
  risk: "medium",
  allowEdit: true,
  arguments: [
    { name: "audience", label: "Audience", type: "text", value: "Members", required: true },
    {
      name: "note",
      label: "Note",
      type: "textarea",
      value: "Ready for review",
      description: "Included in the delivery.",
    },
    {
      name: "copies",
      label: "Copies",
      type: "number",
      value: 1,
      validate: (value: number) => (value < 1 ? "Enter at least one copy." : undefined),
    },
    { name: "appendix", label: "Include appendix", type: "boolean", value: false },
    { name: "document", label: "Document", type: "text", value: "Weekly brief", readOnly: true },
  ],
} as const satisfies ToolApprovalRequest

it("leaves non-opted-in requests and payloads unchanged", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const { rerender } = render(
    <ToolApproval request={{ ...editable, allowEdit: false }} onDecision={onDecision} />,
  )
  expect(screen.queryByRole("textbox", { name: "Audience" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(onDecision).toHaveBeenLastCalledWith({
    requestId: "brief",
    decision: "approve",
    signal: expect.any(AbortSignal),
  })
  rerender(<ToolApproval request={{ ...editable, id: "empty", arguments: [] }} onDecision={onDecision} />)
  expect(screen.queryByRole("button", { name: "Reset edits" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(onDecision).toHaveBeenLastCalledWith({
    requestId: "empty",
    decision: "approve",
    signal: expect.any(AbortSignal),
  })
})

it("tracks and resets edits before submitting the original arguments", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  render(<ToolApproval request={editable} onDecision={onDecision} />)
  const audience = screen.getByRole("textbox", { name: "Audience" })
  const note = screen.getByRole("textbox", { name: "Note" })
  const reset = screen.getByRole("button", { name: "Reset edits" })
  expect(reset).toHaveAttribute("aria-disabled", "true")
  expect(note).toHaveAccessibleDescription("Included in the delivery.")
  expect(screen.getByText("Weekly brief")).toBeVisible()
  await user.clear(audience)
  await user.type(audience, "Reviewers")
  expect(audience).toHaveAccessibleDescription("Edited")
  expect(screen.getByRole("button", { name: "Approve edits" })).toBeEnabled()
  await user.clear(audience)
  await user.type(audience, "Members")
  expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled()
  await user.type(note, " today")
  await user.click(reset)
  expect(reset).toHaveFocus()
  expect(note).toHaveValue("Ready for review")
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(onDecision).toHaveBeenCalledWith({
    requestId: "brief",
    decision: "approve",
    signal: expect.any(AbortSignal),
    edited: false,
    arguments: {
      audience: "Members",
      note: "Ready for review",
      copies: 1,
      appendix: false,
      document: "Weekly brief",
    },
  })
})

it("focuses the first invalid field, resets errors, and still permits rejection", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  render(<ToolApproval request={editable} onDecision={onDecision} />)
  const audience = screen.getByRole("textbox", { name: "Audience" })
  const copies = screen.getByRole("spinbutton", { name: "Copies" })
  await user.clear(audience)
  await user.clear(copies)
  await user.type(copies, "0")
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(onDecision).not.toHaveBeenCalled()
  expect(audience).toHaveFocus()
  expect(audience).toHaveAttribute("aria-invalid", "true")
  expect(copies).toHaveAccessibleDescription(/Enter at least one copy/)
  await user.click(screen.getByRole("button", { name: "Reset edits" }))
  expect(audience).not.toHaveAttribute("aria-invalid")
  expect(copies).toHaveValue(1)
  await user.clear(audience)
  await user.click(screen.getByRole("button", { name: "Reject" }))
  expect(onDecision).toHaveBeenCalledWith({
    requestId: "brief",
    decision: "reject",
    signal: expect.any(AbortSignal),
  })
  expect(screen.queryByText("Edited")).not.toBeInTheDocument()
})

it("keeps failed edits for retry and displays the approved snapshot", async () => {
  let finish!: (value: { error: string }) => void
  const attempt = new Promise<{ error: string }>((resolve) => {
    finish = resolve
  })
  const onDecision = vi
    .fn<(_action: ToolApprovalAction) => Promise<{ error: string } | undefined>>()
    .mockReturnValueOnce(attempt)
    .mockResolvedValueOnce(undefined)
  const user = userEvent.setup()
  render(<ToolApproval request={editable} onDecision={onDecision} />)
  const audience = screen.getByRole("textbox", { name: "Audience" })
  const copies = screen.getByRole("spinbutton", { name: "Copies" })
  await user.clear(audience)
  await user.type(audience, "Reviewers")
  await user.clear(copies)
  await user.type(copies, "2")
  await user.click(screen.getByRole("checkbox", { name: "Include appendix" }))
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  const expected = {
    requestId: "brief",
    decision: "approve",
    signal: expect.any(AbortSignal),
    edited: true,
    arguments: {
      audience: "Reviewers",
      note: "Ready for review",
      copies: 2,
      appendix: true,
      document: "Weekly brief",
    },
  }
  expect(onDecision).toHaveBeenCalledWith(expected)
  expect(audience).toBeDisabled()
  expect(screen.getByRole("status")).toHaveTextContent("Submitting edited approval…")
  await act(async () => finish({ error: "Save failed" }))
  expect(screen.getByRole("alert")).toHaveTextContent("Save failed")
  expect(audience).toHaveValue("Reviewers")
  expect(copies).toHaveValue(2)
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(onDecision).toHaveBeenLastCalledWith(expected)
  expect(screen.getByRole("status")).toHaveTextContent("Request approved with edits")
  expect(screen.queryByRole("textbox", { name: "Audience" })).not.toBeInTheDocument()
  expect(screen.getByText("Reviewers")).toBeVisible()
  expect(screen.getByRole("heading", { name: "Publish brief" })).toHaveFocus()
})

it("isolates the draft and abort signal by request ID", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn((_action: ToolApprovalAction) => new Promise<void>(() => {}))
  const { rerender } = render(<ToolApproval request={editable} onDecision={onDecision} />)
  const audience = screen.getByRole("textbox", { name: "Audience" })
  await user.clear(audience)
  await user.type(audience, "Reviewers")
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  rerender(<ToolApproval request={{ ...editable, id: "new-brief" }} onDecision={onDecision} />)
  expect(onDecision.mock.calls[0][0].signal.aborted).toBe(true)
  expect(screen.getByRole("textbox", { name: "Audience" })).toHaveValue("Members")
  expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled()
})

it("reopens reviewed requests with the host's persisted approval arguments", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const { rerender } = render(<ApprovalInbox requests={[editable]} onDecision={onDecision} />)
  const audience = screen.getByRole("textbox", { name: "Audience" })
  await user.clear(audience)
  await user.type(audience, "Local draft")
  rerender(
    <ApprovalInbox
      requests={[
        {
          ...editable,
          decision: "approve",
          resolvedEdited: true,
          resolvedArguments: {
            audience: "Saved audience",
            note: "",
            copies: 2,
            appendix: true,
            document: "Weekly brief",
          },
        },
      ]}
      onDecision={onDecision}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Reviewed 1" }))
  const row = screen.getByRole("list", { name: "Approval requests" })
  expect(within(row).getByRole("button", { name: /Approved with edits/ })).toBeVisible()
  const card = screen.getByRole("region", { name: "Publish brief" })
  expect(within(card).getByText("Saved audience")).toBeVisible()
  expect(within(card).getByRole("status")).toHaveTextContent("Request approved with edits")
  expect(within(card).queryByText("Local draft")).not.toBeInTheDocument()
})

it("keeps validation associated with field identity through host reorder and replacement", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const { rerender } = render(<ToolApproval request={editable} onDecision={onDecision} />)
  await user.clear(screen.getByRole("textbox", { name: "Audience" }))
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  const reordered = [...editable.arguments].reverse()
  rerender(<ToolApproval request={{ ...editable, arguments: reordered }} onDecision={onDecision} />)
  expect(screen.getByRole("textbox", { name: "Audience" })).toHaveAttribute("aria-invalid", "true")
  expect(screen.getByRole("textbox", { name: "Note" })).not.toHaveAttribute("aria-invalid")
  const replacement = { ...editable.arguments[0], value: "New audience" }
  rerender(<ToolApproval request={{ ...editable, arguments: [replacement] }} onDecision={onDecision} />)
  expect(screen.getByRole("textbox", { name: "Audience" })).toHaveValue("New audience")
  expect(screen.getByRole("textbox", { name: "Audience" })).not.toHaveAttribute("aria-invalid")
})

it("does not submit an enclosing form on Enter and moves focus after external resolution", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const onSubmit = vi.fn((event) => event.preventDefault())
  const form = (resolvedDecision?: "approve") => (
    <form onSubmit={onSubmit}>
      <ToolApproval request={editable} onDecision={onDecision} resolvedDecision={resolvedDecision} />
      <button type="submit">Submit form</button>
    </form>
  )
  const { rerender } = render(form())
  const audience = screen.getByRole("textbox", { name: "Audience" })
  audience.focus()
  await user.keyboard("{Enter}")
  expect(onSubmit).not.toHaveBeenCalled()
  expect(onDecision).not.toHaveBeenCalled()
  rerender(form("approve"))
  expect(screen.getByRole("heading", { name: "Publish brief" })).toHaveFocus()
})

it("rejects ambiguous names and invalid defaults without exposing validator exceptions", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const request: ToolApprovalRequest = {
    ...editable,
    arguments: [
      { type: "number", name: "count", label: "Count", value: Infinity, readOnly: true },
      {
        type: "text",
        name: "type",
        label: "Type",
        value: "A",
        validate: () => {
          throw new Error("exception details are private")
        },
      },
      { type: "text", name: "type", label: "Duplicate type", value: "B" },
    ],
  }
  render(<ToolApproval request={request} onDecision={onDecision} />)
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(screen.getByText("Enter a valid number.")).toBeVisible()
  expect(screen.getByRole("textbox", { name: "Type" })).toHaveAccessibleDescription(
    "Unable to validate this value.",
  )
  expect(screen.getByRole("textbox", { name: "Duplicate type" })).toHaveAccessibleDescription(
    "Argument names must be unique.",
  )
  expect(screen.queryByText("exception details are private")).not.toBeInTheDocument()
  expect(onDecision).not.toHaveBeenCalled()
  await user.click(screen.getByRole("button", { name: "Reject" }))
  expect(onDecision).toHaveBeenCalledOnce()
})

it("treats prototype-like names as literal own keys in the immutable approval snapshot", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn((_action: ToolApprovalAction) => undefined)
  render(
    <ToolApproval
      request={{
        ...editable,
        arguments: [
          { type: "text", name: "__proto__", label: "Prototype", value: "Literal" },
          { type: "text", name: "constructor", label: "Constructor", value: "Also literal" },
        ],
      }}
      onDecision={onDecision}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Approve" }))
  const args = onDecision.mock.calls[0][0].arguments!
  expect(Object.hasOwn(args, "__proto__")).toBe(true)
  expect(Object.getPrototypeOf(args)).toBe(Object.prototype)
  expect(args.constructor).toBe("Also literal")
  expect(Object.isFrozen(args)).toBe(true)
})

it("blocks approval when a proposed single-line argument contains hidden CR or LF characters", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn()
  const request: ToolApprovalRequest = {
    ...editable,
    arguments: [{ type: "text", name: "target", label: "Target", value: "North\r\nSouth" }],
  }
  render(<ToolApproval request={request} onDecision={onDecision} />)
  const target = screen.getByRole("textbox", { name: "Target" })
  expect(target).toHaveValue("NorthSouth")
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(onDecision).not.toHaveBeenCalled()
  expect(target).toHaveFocus()
  expect(target).toHaveAccessibleDescription(/Line breaks are not allowed/)
  await user.clear(target)
  await user.type(target, "North")
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(onDecision).toHaveBeenCalledWith(
    expect.objectContaining({ arguments: { target: "North" }, edited: true }),
  )
})

it.each(["1e-400", "9007199254740993", "0.10000000000000001"])(
  "blocks lossy numeric approval of %s before host validation but permits reset and rejection",
  async (draft) => {
    const user = userEvent.setup()
    const onDecision = vi.fn()
    const validate = vi.fn()
    const request: ToolApprovalRequest = {
      ...editable,
      arguments: [{ type: "number", name: "offset", label: "Offset", value: 0, validate }],
    }
    render(<ToolApproval request={request} onDecision={onDecision} />)
    const offset = screen.getByRole("spinbutton", { name: "Offset" })
    fireEvent.change(offset, { target: { value: draft } })
    expect(offset).toHaveDisplayValue(draft)
    await user.click(screen.getByRole("button", { name: /^Approve/ }))
    expect(onDecision).not.toHaveBeenCalled()
    expect(validate).not.toHaveBeenCalled()
    expect(offset).toHaveFocus()
    expect(offset).toHaveAttribute("aria-invalid", "true")
    expect(offset).toHaveAccessibleDescription(/This number would be rounded/)
    await user.click(screen.getByRole("button", { name: "Reset edits" }))
    expect(offset).toHaveDisplayValue("0")
    expect(offset).not.toHaveAttribute("aria-invalid")
    fireEvent.change(offset, { target: { value: draft } })
    await user.click(screen.getByRole("button", { name: "Reject" }))
    expect(onDecision).toHaveBeenCalledWith({
      requestId: "brief",
      decision: "reject",
      signal: expect.any(AbortSignal),
    })
  },
)

it.each([
  ["1.0", 1],
  ["1e3", 1000],
  ["001.2500", 1.25],
  ["-0.00", -0],
  ["5.0E-324", 5e-324],
] as const)("preserves equivalent number spellings such as %s", async (draft, expected) => {
  const user = userEvent.setup()
  const onDecision = vi.fn((_action: ToolApprovalAction) => undefined)
  const request: ToolApprovalRequest = {
    ...editable,
    arguments: [{ type: "number", name: "offset", label: "Offset", value: 1 }],
  }
  render(<ToolApproval request={request} onDecision={onDecision} />)
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: draft } })
  await user.click(screen.getByRole("button", { name: /^Approve/ }))
  expect(onDecision.mock.calls[0][0].arguments?.offset).toBe(expected)
  expect(onDecision.mock.calls[0][0].edited).toBe(expected !== 1)
})

it("preserves negative zero and treats a change to positive zero as an edit", async () => {
  const user = userEvent.setup()
  const onDecision = vi.fn((_action: ToolApprovalAction) => undefined)
  const request: ToolApprovalRequest = {
    ...editable,
    arguments: [{ type: "number", name: "offset", label: "Offset", value: -0 }],
  }
  const { rerender } = render(<ToolApproval request={request} onDecision={onDecision} />)
  expect(screen.getByRole("spinbutton", { name: "Offset" })).toHaveDisplayValue("-0")
  await user.click(screen.getByRole("button", { name: "Approve" }))
  expect(Object.is(onDecision.mock.calls[0][0].arguments?.offset, -0)).toBe(true)
  expect(onDecision.mock.calls[0][0].edited).toBe(false)
  expect(screen.getByText("-0")).toBeVisible()

  rerender(<ToolApproval request={{ ...request, id: "next" }} onDecision={onDecision} />)
  const offset = screen.getByRole("spinbutton", { name: "Offset" })
  await user.clear(offset)
  await user.type(offset, "0")
  await user.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(Object.is(onDecision.mock.calls[1][0].arguments?.offset, 0)).toBe(true)
  expect(onDecision.mock.calls[1][0].edited).toBe(true)
})
