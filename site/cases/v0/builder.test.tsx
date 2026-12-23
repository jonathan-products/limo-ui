import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { V0Case } from "./V0Case"

const button = (name: string) => screen.getByRole("button", { name })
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
  expect(screen.queryByRole("button", { name: "Open v3" })).toBeNull()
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
  expect(screen.queryByRole("button", { name: "Open v3" })).toBeNull()
  click("Violet bars")
  finish()
  expect(button("Open v3")).toHaveAttribute("aria-pressed", "true")
})

it("preserves selected code file and scroll-independent preview controls", () => {
  tab("Code")
  const select = screen.getByLabelText("Artifact")
  fireEvent.change(select, { target: { value: "Dashboard.tsx" } })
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
