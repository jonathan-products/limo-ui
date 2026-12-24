import { act, render, screen, within, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, it, vi } from "vitest"
import { StackAICase } from "../site/cases/stack-ai/StackAICase"

const button = (name: string) => screen.getByRole("button", { name })
const click = (name: string) => fireEvent.click(button(name))
const field = (name: string) => screen.getByRole("textbox", { name })
const edit = (name: string, value: string) => fireEvent.change(field(name), { target: { value } })
const finish = async () => {
  for (let i = 0; i < 8; i++)
    await act(async () => {
      vi.advanceTimersByTime(500)
    })
}
afterEach(() => {
  vi.useRealTimers()
})

it("adds, configures, wires and removes a new source", async () => {
  const user = userEvent.setup()
  render(<StackAICase />)
  await user.click(button("Add node"))
  await user.click(await screen.findByRole("menuitem", { name: "Text input" }))
  edit("Node name", "Research")
  edit("Input text", "Faster exports")
  click("Connect from Research")
  click("Analyze feedback")
  expect(button("Disconnect Research")).toBeVisible()
  vi.useFakeTimers()
  click("Run workflow")
  await finish()
  expect(screen.getByRole("region", { name: "Output preview" })).toHaveTextContent("Faster exports")
  click("Analyze feedback")
  click("Disconnect Research")
  expect(screen.queryByRole("button", { name: "Disconnect Research" })).toBeNull()
  click("Research")
  click("Delete node")
  expect(screen.queryByRole("button", { name: "Research" })).toBeNull()
})

it("halts on a simulated timeout, retries and clears stale results on edit", async () => {
  render(<StackAICase />)
  vi.useFakeTimers()
  fireEvent.click(screen.getByRole("switch", { name: "Fail next attempt" }))
  click("Run workflow")
  expect(button("Stop run")).toBeEnabled()
  await finish()
  expect(screen.getByRole("alert")).toHaveTextContent("timed out")
  const trace = () => within(screen.getByRole("region", { name: "Run trace" }))
  expect(trace().getByRole("button", { name: "Weekly brief Pending" })).toBeVisible()
  click("Retry")
  await finish()
  expect(trace().getAllByRole("button", { name: /Complete$/ })).toHaveLength(5)
  click("Analyze feedback")
  edit("Prompt", "Summary: {{input}}")
  fireEvent.click(screen.getByRole("radio", { name: "Results" }))
  expect(screen.queryByRole("region", { name: "Run trace" })).toBeNull()
  click("Run workflow")
  await finish()
  expect(screen.getByRole("region", { name: "Output preview" })).toHaveTextContent("Summary:")
})

it("cancels without a late update and explains invalid dependencies", async () => {
  render(<StackAICase />)
  vi.useFakeTimers()
  click("Run workflow")
  click("Stop run")
  await finish()
  expect(screen.queryByRole("region", { name: "Output preview" })).toBeNull()
  click("Analyze feedback")
  click("Disconnect Customer notes")
  click("Disconnect Usage report")
  click("Run workflow")
  await finish()
  expect(screen.getByRole("alert")).toHaveTextContent("Connect an input")
})

it("retains completed trace steps after stopping and starts a fresh run", async () => {
  render(<StackAICase />)
  vi.useFakeTimers()
  click("Run workflow")
  await act(async () => vi.advanceTimersByTime(400))
  click("Stop run")
  expect(screen.getByText("Run stopped", { exact: true })).toBeVisible()
  const trace = within(screen.getByRole("region", { name: "Run trace" }))
  await finish()
  expect(trace.getByRole("button", { name: "Customer notes Complete" })).toBeVisible()
  expect(trace.getByRole("button", { name: "Usage report Pending" })).toBeVisible()
  click("Run workflow")
  expect(trace.queryByRole("button", { name: /Complete$/ })).toBeNull()
})

it("rejects self, duplicate and reversed input connections, and restores the outgoing port on Escape", () => {
  render(<StackAICase />)
  const port = button("Connect from Customer notes")
  fireEvent.click(port)
  click("Customer notes")
  expect(screen.getByText(/different node/)).toBeVisible()
  click("Usage report")
  expect(screen.getByText(/cannot receive/)).toBeVisible()
  click("Analyze feedback")
  expect(screen.getByText(/Already connected/)).toBeVisible()
  fireEvent.keyDown(button("Analyze feedback"), { key: "Escape" })
  expect(port).toHaveFocus()
  fireEvent.click(port)
  click("Cancel connection")
  expect(port).toHaveAttribute("aria-pressed", "false")
  click("Edit Customer notes")
  expect(field("Node name")).toHaveValue("Customer notes")
})

it("tracks pointer movement, cancellation and keyboard positioning independently from zoom", () => {
  render(<StackAICase />)
  const card = button("Customer notes")
  const edge = document.querySelector("[data-edge]")!
  const before = edge.getAttribute("d")
  const pointer = { pointerId: 2, isPrimary: true, clientX: 30, clientY: 30, button: 0 }
  fireEvent.pointerDown(card, pointer)
  fireEvent.pointerMove(card, { ...pointer, clientX: 80 })
  expect(edge.getAttribute("d")).not.toBe(before)
  fireEvent.lostPointerCapture(card, pointer)
  expect(edge.getAttribute("d")).toBe(before)
  fireEvent.pointerDown(card, pointer)
  fireEvent.pointerMove(card, { ...pointer, clientY: 50 })
  fireEvent.pointerUp(card, pointer)
  const moved = edge.getAttribute("d")
  expect(moved).not.toBe(before)
  fireEvent.keyDown(card, { key: "ArrowRight" })
  expect(edge.getAttribute("d")).not.toBe(moved)
  click("Zoom in")
  click("Zoom out")
  click("Reset zoom")
})

it("rejects a cycle between AI steps and recovers an empty prompt", async () => {
  const user = userEvent.setup()
  render(<StackAICase />)
  await user.click(button("Add node"))
  await user.click(await screen.findByRole("menuitem", { name: "AI step" }))
  click("Connect from Analyze feedback")
  click("AI step 6")
  click("Connect from AI step 6")
  click("Analyze feedback")
  expect(screen.getByText(/create a cycle/)).toBeVisible()
  click("Connect from AI step 6")
  edit("Prompt", " ")
  vi.useFakeTimers()
  click("Run workflow")
  await finish()
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a name and content")
  click("Edit node")
  edit("Prompt", "Highlights")
  click("Run workflow")
  await finish()
  expect(screen.getByText("Run complete")).toBeVisible()
})

it("moves focus between the inspector and the selected canvas node", () => {
  render(<StackAICase />)
  click("Customer notes")
  click("Show inspector")
  expect(screen.getByRole("complementary", { name: "Inspector" })).toHaveFocus()
  click("Back to canvas")
  expect(button("Customer notes")).toHaveFocus()
})

it("tests just the selected step with edited sample data and preserves the inputs", async () => {
  render(<StackAICase />)
  fireEvent.click(screen.getByRole("radio", { name: "Test data" }))
  edit("Customer notes", "A new workspace. More details.")
  fireEvent.click(screen.getByRole("radio", { name: "Configure" }))
  vi.useFakeTimers()
  click("Test step")
  await finish()
  const trace = within(screen.getByRole("region", { name: "Run trace" }))
  expect(trace.getAllByRole("button", { name: /Complete$/ })).toHaveLength(3)
  expect(trace.queryByRole("button", { name: /Weekly brief/ })).toBeNull()
  expect(screen.getByRole("region", { name: "Output preview" })).toHaveTextContent("A new workspace.")
})

it("finds a step type and recovers from empty search", async () => {
  const user = userEvent.setup()
  render(<StackAICase />)
  await user.click(button("Add node"))
  const search = await screen.findByLabelText("Search nodes")
  fireEvent.change(search, { target: { value: "nowhere" } })
  expect(screen.getByText(/No matching nodes/)).toBeVisible()
  fireEvent.change(search, { target: { value: "output" } })
  fireEvent.keyDown(search, { key: "Enter" })
  expect(field("Node name")).toHaveValue("Output 6")
})

it("cancels a pan and exits selection mode without editing any inputs", () => {
  render(<StackAICase />)
  click("Pan canvas")
  const plane = document.querySelector(".sa-viewport")!
  const origin = plane.scrollLeft
  const at = { isPrimary: true, pointerId: 4, button: 0, clientX: 100, clientY: 110 }
  fireEvent.pointerDown(plane, at)
  fireEvent.pointerMove(plane, { ...at, clientX: 70 })
  expect(plane.scrollLeft).toBe(origin + 30)
  fireEvent.keyDown(plane, { key: "Escape" })
  expect(plane.scrollLeft).toBe(origin)
  click("Box select")
  fireEvent.pointerDown(plane, at)
  fireEvent.pointerMove(plane, { ...at, clientX: 55, clientY: 77 })
  fireEvent.pointerUp(plane, at)
  expect(button("Select nodes")).toHaveAttribute("aria-pressed", "true")
  expect(field("Node name")).toHaveValue("Analyze feedback")
})

it("changes output format, inspects a direct input and copies the exact result", async () => {
  const user = userEvent.setup()
  render(<StackAICase />)
  fireEvent.click(screen.getByRole("radio", { name: "Results" }))
  click("Review test data")
  expect(field("Customer notes")).toBeVisible()
  click("Connect from Usage report")
  click("Weekly brief")
  fireEvent.click(screen.getByRole("radio", { name: "Checklist" }))
  vi.useFakeTimers()
  click("Run workflow")
  await finish()
  vi.useRealTimers()
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue()
  await user.click(button("Copy Weekly brief"))
  expect(write).toHaveBeenCalledWith(expect.stringContaining("☐ 42%"))
  expect(write).toHaveBeenCalledWith(expect.stringContaining("\nKey findings from this week:\n☐ Teams"))
  expect(write.mock.calls[0][0].match(/☐ /g)).toHaveLength(3)
  click("Show on canvas")
  await vi.waitFor(() => expect(button("Customer notes")).toHaveFocus())
})

it("duplicates the selected step, keeping its dependencies", async () => {
  const user = userEvent.setup()
  render(<StackAICase />)
  await user.click(button("Node actions"))
  await user.click(await screen.findByRole("menuitem", { name: "Duplicate node" }))
  expect(field("Node name")).toHaveValue("Analyze feedback copy")
  expect(button("Disconnect Customer notes")).toBeVisible()
})

it("drops the draft wire on an output and abandons a cancelled wire", () => {
  render(<StackAICase />)
  const port = button("Connect from Usage report")
  const point = { pointerId: 6, button: 0, isPrimary: true, clientX: 60, clientY: 80 }
  const wire = document.querySelector(".sa-wire path")
  fireEvent.pointerDown(port, point)
  fireEvent.pointerMove(port, point)
  expect(wire).toHaveAttribute("d")
  fireEvent.keyDown(port, { key: "Escape" })
  expect(wire).not.toHaveAttribute("d")
  fireEvent.pointerDown(port, point)
  fireEvent.pointerMove(port, point)
  const hit = vi.fn().mockReturnValue(button("Weekly brief"))
  const previous = Object.getOwnPropertyDescriptor(document, "elementFromPoint")
  Object.defineProperty(document, "elementFromPoint", { value: hit, configurable: true })
  try {
    fireEvent.pointerUp(port, point)
    fireEvent.click(port, { detail: 1 })
    expect(hit).toHaveBeenCalledWith(60, 80)
    expect(button("Disconnect Usage report")).toBeVisible()
    expect(port).toHaveAttribute("aria-pressed", "false")
  } finally {
    if (previous) Object.defineProperty(document, "elementFromPoint", previous)
    else Reflect.deleteProperty(document, "elementFromPoint")
  }
})

it("arranges a marquee group and clears selection without losing stop evidence", async () => {
  render(<StackAICase />)
  vi.useFakeTimers()
  click("Run workflow")
  await act(async () => vi.advanceTimersByTime(400))
  click("Stop run")
  const plane = document.querySelector(".sa-viewport")!
  const box = document.querySelector(".sa-box")!
  vi.spyOn(box, "getBoundingClientRect").mockReturnValue(new DOMRect(-20, -20, 40, 40))
  const at = { pointerId: 1, isPrimary: true, clientX: 50, clientY: 50, button: 0 }
  for (const action of ["Arrange in column", "Arrange in row", "Clear selection"]) {
    click("Box select")
    fireEvent.pointerDown(plane, at)
    fireEvent.pointerMove(plane, { ...at, clientX: 150 })
    fireEvent.pointerUp(plane, at)
    expect(screen.getByText("5 selected")).toBeVisible()
    click(action)
    expect(screen.queryByText("5 selected")).toBeNull()
  }
  fireEvent.click(screen.getByRole("radio", { name: "Results" }))
  expect(button("Customer notes Complete")).toBeVisible()
})

it("extends a group with Shift+Enter and keeps a primary selection when it shrinks", () => {
  render(<StackAICase />)
  const toggle = (name: string) => fireEvent.keyDown(button(name), { key: "Enter", shiftKey: true })
  toggle("Customer notes")
  toggle("Weekly brief")
  expect(screen.getByText("3 selected")).toBeVisible()
  toggle("Analyze feedback")
  expect(screen.getByText("2 selected")).toBeVisible()
  expect(field("Node name")).toHaveValue("Customer notes")
  toggle("Weekly brief")
  expect(screen.queryByText("2 selected")).toBeNull()
  toggle("Customer notes")
  expect(button("Customer notes")).toHaveAttribute("aria-pressed", "true")
})

it("keeps the model heading as context and copies the same two tasks in step and full runs", async () => {
  const { advance, begin, initial } = await import("../site/cases/stack-ai/workflow")
  for (const target of ["actions", undefined]) {
    let run = begin(initial, target)
    for (const _step of run.order) run = advance(run)
    expect(run.outputs.actions).toBe(
      [
        "For the next team review",
        "Key findings from this week:",
        "☐ Teams want a shared inbox.",
        "☐ 42% of teams export their feedback each week.",
      ].join("\n"),
    )
    expect(run.order).toHaveLength(target ? 4 : 5)
  }
})

it("never reselects a deleted primary node when a keyboard group shrinks", () => {
  render(<StackAICase />)
  const extend = () => fireEvent.keyDown(button("Customer notes"), { key: "Enter", shiftKey: true })
  extend()
  expect(screen.getByText("2 selected")).toBeVisible()
  click("Delete node")
  expect(field("Node name")).toHaveValue("Customer notes")
  extend()
  expect(button("Customer notes")).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByText("2 selected")).toBeNull()
})

it("leaving the case immediately after Locate cancels pending canvas focus", async () => {
  const view = render(<StackAICase />)
  vi.useFakeTimers()
  fireEvent.click(screen.getByRole("switch", { name: "Fail next attempt" }))
  click("Test step")
  await finish()
  click("Locate")
  view.unmount()
  vi.advanceTimersByTime(40)
})

it("keeps every checklist finding when a prompt puts the input after a heading on the same line", async () => {
  const { advance, begin, initial } = await import("../site/cases/stack-ai/workflow")
  const nodes = initial.nodes.map((node) =>
    node.kind === "model" ? { ...node, text: "Findings: {{input}}" } : node,
  )
  let run = begin({ ...initial, nodes })
  for (const _step of run.order) run = advance(run)
  expect(run.outputs.actions).toContain("Findings:\n☐ Teams want a shared inbox.\n☐ 42%")
})
