import { expect, it, vi } from "vitest"
import { render, screen, fireEvent, act } from "@testing-library/react"
import { CursorCase } from "./CursorCase"
import { copy } from "./copy"
import { initial } from "./model"

it("keeps both dictionaries aligned", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  for (const c of Object.values(copy)) expect(Object.values(c).every((x) => x.trim())).toBe(true)
})
const button = (name: string | RegExp) => screen.getByRole("button", { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
it("preserves exact selection, inline text and history through language changes", () => {
  const { rerender } = render(<CursorCase />)
  click("Select function")
  click("Inline edit")
  fireEvent.change(screen.getByLabelText("Edit instructions"), { target: { value: "跳过周末" } })
  rerender(<CursorCase locale="zh-CN" />)
  expect(screen.getByLabelText("编辑指令")).toHaveValue("跳过周末")
  fireEvent.keyDown(screen.getByLabelText("编辑指令"), { key: "Escape" })
  expect(screen.getByLabelText("src/estimate.ts")).toHaveFocus()
})
it("does not write a suggestion until accepted or after stop", () => {
  vi.useFakeTimers()
  try {
    render(<CursorCase />)
    click("Skip weekends")
    click("Stop")
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.getByLabelText("src/estimate.ts")).toHaveValue(initial.estimate)
    click("Skip weekends")
    act(() => vi.advanceTimersByTime(3000))
    click(/Accept Skip weekends/i)
    expect(screen.getByLabelText("src/estimate.ts")).not.toHaveValue(initial.estimate)
  } finally {
    vi.useRealTimers()
  }
})
function tick() {
  act(() => vi.advanceTimersByTime(1300))
}
it("attaches files by path, recovers missing context, preserves history and never sends an IME choice", () => {
  vi.useFakeTimers()
  try {
    const { container } = render(<CursorCase />)
    const draft = screen.getByLabelText("Message")
    click(/Remove calendar/)
    fireEvent.change(draft, { target: { value: "Where?" } })
    fireEvent.keyDown(draft, { key: "Enter", isComposing: true })
    expect(button("Send message")).toBeEnabled()
    fireEvent.keyDown(draft, { key: "Enter" })
    tick()
    expect(screen.getByText(copy.en.missing)).toBeVisible()
    click("Attach dependencies")
    click("Send message")
    tick()
    expect(container.querySelectorAll(".pc-message")).toHaveLength(2)
    expect(draft).toHaveValue("")
    click("Agent")
    fireEvent.change(draft, { target: { value: "unrelated" } })
    click("Send message")
    expect(screen.getByText(copy.en.unsupported)).toBeVisible()
    click("Close")
    fireEvent.change(draft, { target: { value: "skip weekends" } })
    click("Send message")
    tick()
    click(/Accept Skip weekends/)
    click("Run checks")
    expect(screen.getByText("Passed")).toBeVisible()
    click("Refresh context")
    fireEvent.change(draft, { target: { value: "add tests" } })
    click("Send message")
    expect(screen.getByText(copy.en.scope)).toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})
it("pins the real selection, switches tabs, recovers from manual edits and restores file checkpoints", async () => {
  const { container } = render(<CursorCase />)
  const area = screen.getByLabelText("src/estimate.ts") as HTMLTextAreaElement
  click("Inline edit")
  expect(screen.getByText(copy.en.pick)).toBeVisible()
  click("Select function")
  click("Add selection")
  expect(screen.getByLabelText("Message")).toHaveFocus()
  click("calendar.ts")
  expect(screen.getByLabelText("src/calendar.ts")).toBeInTheDocument()
  click("estimate.ts")
  fireEvent.keyDown(area, { key: "k", ctrlKey: true })
  const code = screen.getByLabelText("src/estimate.ts") as HTMLTextAreaElement
  fireEvent.scroll(code, { target: { scrollTop: 60 } })
  fireEvent.change(code, { target: { value: "// typing" } })
  click("Run checks")
  expect(screen.getByText(copy.en.unrecognized)).toBeVisible()
  fireEvent.click(container.querySelector(".pc-message .pc-ref button")!)
  expect(await screen.findByText(copy.en.staleRef)).toBeVisible()
  click("Show in editor")
  await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  fireEvent.click(container.querySelector(".pc-foot button")!)
  click("Restore files")
  expect(code).toHaveValue(initial.estimate)
})
it("revokes decisions on manual editing, including during a running request", () => {
  vi.useFakeTimers()
  try {
    render(<CursorCase />)
    click("Skip weekends")
    const source = screen.getByLabelText("src/estimate.ts")
    fireEvent.change(source, { target: { value: initial.estimate + "\n// note" } })
    tick()
    expect(screen.getByText(copy.en.stale)).toBeVisible()
    click("Refresh context")
    click("Skip weekends")
    tick()
    click("Review changes · 2")
    click("Accept Skip weekends")
    click("Reject Clarify UTC naming")
    click("Add edge tests")
    tick()
    click("Accept Add edge tests")
    click("Run checks")
    click("Fix month rollover")
    tick()
    click("Accept Fix month rollover")
    click("Run checks")
    expect(screen.getAllByText("Passed")).toHaveLength(3)
  } finally {
    vi.useRealTimers()
  }
})
it("keeps a narrow editing session while switching to context management", () => {
  const old = window.innerWidth
  try {
    window.innerWidth = 390
    render(<CursorCase />)
    click("Select function")
    click("Add selection")
    expect(screen.getByLabelText("Message")).toBeVisible()
    click("Code")
    const area = screen.getByLabelText("src/estimate.ts")
    fireEvent.keyDown(area, { key: "k", metaKey: true })
    fireEvent.change(screen.getByLabelText("Edit instructions"), { target: { value: "other" } })
    click("Suggest edit")
    expect(screen.getByText(copy.en.unsupported)).toBeVisible()
    click("Cancel")
    fireEvent.keyDown(area, { key: "i", ctrlKey: true })
    expect(screen.getByLabelText("Message")).toBeVisible()
  } finally {
    window.innerWidth = old
  }
})
it("filters and opens project files, preserves independent content, and inspects the context meter", async () => {
  const old = window.innerWidth
  try {
    window.innerWidth = 1440
    const { container } = render(<CursorCase />)
    const find = screen.getByLabelText("Find a file")
    fireEvent.change(find, { target: { value: "x-y" } })
    expect(screen.getByText("No matching files")).toBeVisible()
    click("Clear search")
    fireEvent.click(screen.getByRole("treeitem", { name: "calendar.ts" }).querySelector(".limo-tree-row")!)
    expect(screen.getByLabelText("src/calendar.ts")).toBeVisible()
    click("Toggle explorer")
    expect(screen.queryByText("Explorer")).not.toBeInTheDocument()
    click("Toggle explorer")
    fireEvent.click(container.querySelector(".pc-symbol")!)
    expect(screen.getByLabelText("src/estimate.ts")).toHaveFocus()
    click(/^Add file · /)
    await screen.findByText("Context · characters")
    click("tests/estimate.test.ts")
    expect(button(/Remove estimate.test/)).toBeVisible()
  } finally {
    window.innerWidth = old
  }
})
it("keeps a follow-up draft during generation and treats inline cancellation separately", () => {
  vi.useFakeTimers()
  try {
    const { container } = render(<CursorCase />)
    const draft = screen.getByLabelText("Message")
    fireEvent.change(draft, { target: { value: "Why?" } })
    click("Send message")
    fireEvent.change(draft, { target: { value: "My next question" } })
    tick()
    expect(draft).toHaveValue("My next question")
    click("Select function")
    click("Inline edit")
    click("Suggest edit")
    fireEvent.keyDown(screen.getByLabelText("Edit instructions"), { key: "Escape" })
    tick()
    expect(draft).toHaveValue("My next question")
    expect(container.querySelectorAll(".pc-message")).toHaveLength(2)
    expect(screen.queryByRole("button", { name: "Accept Skip weekends" })).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})
it("does not expand a pinned loop when refreshing edited source", () => {
  vi.useFakeTimers()
  try {
    render(<CursorCase />)
    click(/Friday order/)
    click("Add selection")
    const area = screen.getByLabelText("src/estimate.ts")
    fireEvent.change(area, { target: { value: "// keep\n" + initial.estimate } })
    click("Refresh context")
    expect(button(/Remove estimate.ts:20–22/)).toBeVisible()
    click("Agent")
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "skip weekends" } })
    click("Send message")
    tick()
    expect(button("Accept Skip weekends")).toBeVisible()
    expect(screen.queryByRole("button", { name: "Accept Clarify UTC naming" })).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})
