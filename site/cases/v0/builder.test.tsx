import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { V0Case } from "./V0Case"

const button = (name: string) =>
  screen.getByRole("button", { name: name.startsWith("Open v") ? new RegExp(name + " ") : name })
const click = (name: string) => fireEvent.click(button(name))
const tab = (name: string) => fireEvent.click(screen.getByRole("radio", { name }))
const edit = (prompt: string) =>
  fireEvent.change(screen.getByLabelText("Describe a change"), { target: { value: prompt } })
const send = (prompt: string) => {
  edit(prompt)
  click("Send message")
}
const finish = () => {
  for (let step = 0; step < 4; step++) act(() => vi.advanceTimersByTime(1000))
}
beforeEach(() => {
  vi.useFakeTimers()
  render(<V0Case />)
})
afterEach(() => vi.useRealTimers())

it("keeps the captured base on pause, browse and resume, and protects the inspected version", () => {
  send("Use violet bars")
  act(() => vi.advanceTimersByTime(650))
  click("Stop response")
  finish()
  expect(screen.queryByRole("button", { name: /Open v3 / })).toBeNull()
  click("Open v1")
  expect(screen.queryByText("Recent orders")).toBeNull()
  click("Continue")
  finish()
  expect(button("Open v1")).toHaveAttribute("aria-pressed", "true")
  click("Open v3")
  expect(screen.getByRole("heading", { name: "Recent orders" })).toBeVisible()
  tab("Code")
  expect(JSON.parse(screen.getByLabelText("JSON code").textContent!)).toMatchObject({
    accent: "violet",
    chart: "bars",
    orders: true,
  })
})

it("identifies both accent samples in the same order as the compared dashboards", () => {
  send("Violet bars")
  finish()
  tab("History")
  expect(screen.getByText("Blue")).toHaveAttribute("data-accent", "blue")
  expect(screen.getByText("Violet")).toHaveAttribute("data-accent", "violet")
})

it("compares snapshots and creates a fresh revision on restore and follow-up", () => {
  tab("History")
  click("v1")
  expect(screen.getByText("14 days")).toBeVisible()
  click("Restore v1")
  expect(button("Open v3")).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByText("Recent orders")).toBeNull()
  send('Rename to "North coast"')
  finish()
  expect(screen.getByRole("heading", { name: "North coast" })).toBeVisible()
  expect(screen.queryByText("Recent orders")).toBeNull()
  click("Open v2")
  expect(screen.getByRole("heading", { name: "Store overview" })).toBeVisible()
})

it("starts each comparison on the selected revision and keeps the side through filter resets", () => {
  tab("History")
  tab("Before v1")
  click("Reset filters")
  expect(screen.getByRole("radio", { name: "Before v1" })).toBeChecked()
  click("v1")
  expect(screen.getByRole("radio", { name: "After v1" })).toBeChecked()
})

it("preserves earlier messages during a build and follows subsequent output at the end", () => {
  const log = screen.getByRole("log", { name: "Project conversation" })
  Object.defineProperties(log, { scrollHeight: { value: 720 }, clientHeight: { value: 320 } })
  fireEvent.scroll(log, { target: { scrollTop: 46 } })
  send("Use violet bars")
  finish()
  expect(log.scrollTop).toBe(46)
  fireEvent.scroll(log, { target: { scrollTop: 400 } })
  send("Use orange")
  finish()
  expect(log.scrollTop).toBe(log.scrollHeight)
})

it("recovers unsupported input and cancels a stopped request without stale work", () => {
  send("Deploy everything")
  finish()
  expect(screen.getByRole("alert")).toHaveTextContent(/try/i)
  click("Edit request")
  expect(screen.getByLabelText("Describe a change")).toHaveFocus()
  expect(screen.getByLabelText("Describe a change")).toHaveValue("Deploy everything")
  send("Make it compact")
  click("Stop response")
  click("Discard")
  finish()
  expect(screen.queryByRole("button", { name: /Open v3 / })).toBeNull()
  click("Violet bars")
  finish()
  expect(button("Open v3")).toHaveAttribute("aria-pressed", "true")
})

it("preserves selected code file and scroll-independent preview controls", async () => {
  tab("Code")
  const select = screen.getByLabelText("Artifact")
  fireEvent.change(select, { target: { value: "Dashboard.tsx" } })
  expect(screen.getByText("Loading Dashboard.tsx…")).toBeVisible()
  fireEvent.change(select, { target: { value: "dashboard.css" } })
  await act(async () => vi.dynamicImportSettled())
  expect(screen.queryByLabelText("TSX code")).toBeNull()
  expect(screen.getByLabelText("CSS code")).toHaveTextContent(".ns-dashboard")
  fireEvent.change(select, { target: { value: "Dashboard.tsx" } })
  await act(async () => vi.dynamicImportSettled())
  expect(screen.getByLabelText("TSX code")).toHaveTextContent("function Dashboard")
  tab("Preview")
  click("Mobile preview")
  click("Expand workspace")
  fireEvent.keyDown(button("Exit expanded view"), { key: "Escape" })
  expect(button("Mobile preview")).toHaveAttribute("aria-pressed", "true")
  click("Desktop preview")
  tab("Code")
  expect(screen.getByLabelText("Artifact")).toHaveValue("Dashboard.tsx")
})

it("validates design JSON, never accepts source instructions, and commits a new usable version", () => {
  tab("Code")
  click("Edit design")
  const area = screen.getByLabelText("Design JSON")
  const design = JSON.parse(area.textContent!)
  for (const invalid of [
    "{",
    JSON.stringify({ ...design, script: "alert()" }),
    JSON.stringify({ ...design, days: 99 }),
  ]) {
    fireEvent.change(area, { target: { value: invalid } })
    click("Save version")
    expect(screen.getByRole("alert")).toBeVisible()
  }
  fireEvent.change(area, {
    target: { value: JSON.stringify({ ...design, title: "Coastline", accent: "teal", compact: true }) },
  })
  click("Save version")
  expect(button("Open v3")).toHaveAttribute("aria-pressed", "true")
  tab("Preview")
  expect(screen.getByRole("heading", { name: "Coastline" })).toBeVisible()
})

it("resets the comparison, inspects its other version and dismisses errors without losing a draft", () => {
  click("Violet bars")
  finish()
  tab("History")
  fireEvent.change(screen.getByLabelText("Compare from"), { target: { value: "v1" } })
  click("Reset filters")
  click("Inspect v1")
  click("Latest v3")
  send("Unknown request")
  edit("Use orange")
  finish()
  click("Dismiss")
  expect(screen.getByLabelText("Describe a change")).toHaveValue("Use orange")
  tab("Code")
  click("Edit design")
  click("Save version")
  expect(screen.getByRole("alert")).toHaveTextContent("Change at least")
  click("Cancel")
})

it("navigates a small workspace, returns with Escape and focuses the completed preview", () => {
  const host = screen.getByRole("region", { name: "UI builder" })
  const measure = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(390)
  const original = window.ResizeObserver
  try {
    vi.stubGlobal("ResizeObserver", undefined)
    const extra = render(<V0Case />)
    const chat = extra.container.querySelector<HTMLElement>('[role="radio"]')!
    fireEvent.click(chat)
    const input = extra.container.querySelector("textarea")!
    fireEvent.keyDown(chat, { key: "Tab" })
    expect(input).toHaveFocus()
    fireEvent.keyDown(input, { key: "Escape" })
    expect(extra.container.querySelector("[aria-checked=true]")).toHaveFocus()
    fireEvent.click(chat)
    fireEvent.change(input, { target: { value: "Use teal bars" } })
    fireEvent.keyDown(input, { key: "Enter" })
    finish()
    expect(extra.container.querySelector(".vb-window")).toHaveFocus()
    expect(host).toBeVisible()
  } finally {
    vi.unstubAllGlobals()
    window.ResizeObserver = original
    measure.mockRestore()
  }
})
