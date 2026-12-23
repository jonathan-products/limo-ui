import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi, afterEach } from "vitest"
import { PerplexityCase } from "./PerplexityCase"
import { blank, initial, pending, research, submit as send, updateLast } from "./desk"

const button = (name: string | RegExp) => screen.getByRole("button", { name })
const ask = () => screen.getByRole("textbox", { name: "Research question" })
const click = (name: string | RegExp) => fireEvent.click(button(name))
function submit(text: string) {
  fireEvent.change(ask(), { target: { value: text } })
  fireEvent.keyDown(ask(), { key: "Enter" })
}
function advance(count = 4) {
  for (let i = 0; i < count; i++) act(() => vi.advanceTimersByTime(1300))
}
afterEach(() => vi.useRealTimers())
it("keeps each answer tied to its own extracts, even when a citation number repeats", () => {
  render(<PerplexityCase />)
  expect(screen.getByRole("table")).toHaveTextContent("Nori")
  click(/^Data handling/)
  expect(button(/Citation 1:/)).toHaveAccessibleName(/Data handling/)
  expect(screen.queryByRole("table")).toBeNull()
  click(/^AI tools/)
  expect(screen.getAllByRole("button", { name: /Citation 1:/ })[0]).toHaveAccessibleName(/Nori/)
})
it("pauses a running search, preserves its draft across history, then completes once", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  submit("Cost per seat")
  advance(1)
  click("Stop research")
  fireEvent.change(ask(), { target: { value: "next idea" } })
  click(/^Data handling rules$/)
  advance()
  click(/^AI tools/)
  expect(ask()).toHaveValue("next idea")
  expect(screen.getByText("1 of 3 complete")).toBeVisible()
  click("Resume research")
  advance()
  expect(screen.getAllByRole("heading", { name: "Cost per seat" })).toHaveLength(1)
  expect(screen.getAllByRole("table")).toHaveLength(2)
})
it("does not invent evidence for unknown questions, and offers recovery", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  click("New research")
  expect(button("Start research")).toBeDisabled()
  submit("Ocean currents")
  advance()
  expect(screen.getByText("No matching evidence")).toBeVisible()
  expect(screen.queryByText(/Nori pilot/)).toBeNull()
  expect(screen.queryByRole("list", { name: "Example sources" })).toBeNull()
  expect(screen.getByText("No records matched this question and scope.")).toBeVisible()
  click("Edit question")
  expect(ask()).toHaveFocus()
  expect(ask()).toHaveValue("Ocean currents")
})
it("narrows history without losing the active report", () => {
  render(<PerplexityCase />)
  const nav = within(screen.getByRole("navigation", { name: "Research history" }))
  fireEvent.change(nav.getByRole("searchbox"), { target: { value: "absent" } })
  expect(nav.getByText("No matching threads")).toBeVisible()
  expect(screen.getByRole("table")).toBeVisible()
})

it("keeps an unsent draft while exploring a suggested question", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  fireEvent.change(ask(), { target: { value: "My next question" } })
  click("What will eight seats cost?")
  expect(ask()).toHaveValue("My next question")
  advance()
  expect(screen.getAllByRole("table")).toHaveLength(2)
})

it("restores the original claim after preview and history changes", () => {
  render(<PerplexityCase />)
  click("Preview Moss pilot results")
  const passage = screen.getByRole("region", { name: "Selected passage" })
  expect(passage).toHaveTextContent("Pilot logs")
  expect(passage).toHaveTextContent("tested Moss for meeting notes")
  click("Data handling rules")
  click("AI tools for design")
  click("Back to claim")
  expect(button(/Citation 2: Moss/)).toHaveFocus()
})
it("restores the exact table or lead citation across turns and history remounts", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  submit("Nori price")
  advance()
  const citation = (turn: number, occurrence: number) =>
    within(screen.getAllByRole("article")[turn]).getAllByRole("button", {
      name: /Citation 1: Nori/,
    })[occurrence]
  for (const [turn, occurrence] of [
    [0, 1],
    [1, 1],
    [0, 0],
  ]) {
    fireEvent.click(citation(turn, occurrence))
    fireEvent.click(screen.getByText("Preview source"))
    click("Data handling rules")
    click("AI tools for design")
    click("Back to claim")
    expect(citation(turn, occurrence)).toHaveFocus()
  }
})
it("ranks the requested tools by time and retains the per-seat basis on return", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  submit("Moss vs Kite: most time saved?")
  advance()
  const latest = screen.getAllByRole("article").at(-1)!
  expect(latest.querySelector(".quarry-lead")).toHaveTextContent("Kite")
  fireEvent.click(within(latest).getByRole("radio", { name: "Per seat" }))
  expect(within(latest).getByRole("table")).toHaveTextContent("$24")
})

it("toggles source details, reveals evidence and restores control focus", () => {
  render(<PerplexityCase />)
  click("Close sources")
  expect(button("Show sources")).toHaveFocus()
  click("5 sources")
  click("Preview Pilot budget & rollout")
  expect(screen.getByRole("region", { name: "Selected passage" })).toHaveTextContent("$160")
  fireEvent.keyDown(screen.getByRole("region", { name: "Selected passage" }), { key: "Escape" })
  expect(button(/Citation 4: Pilot/)).toHaveFocus()
  click("Research complete")
  expect(screen.getByText("3 of 3 complete")).toBeVisible()
  click("Research complete")
  expect(screen.queryByText("3 of 3 complete")).toBeNull()
})
it("retains an automatic pause and resumes without sending a second prompt", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  click("New research")
  click("Which tool saves the most time?")
  advance(1)
  click("Eight-seat budget")
  advance()
  click(/Which tool saves the most time\?Paused|Which tool saves the most time\? Paused/)
  expect(button("Resume research")).toBeVisible()
  submit("draft only")
  click("Resume research")
  advance()
  expect(ask()).toHaveValue("draft only")
  expect(screen.getAllByRole("article")).toHaveLength(1)
})
it("routes a pressed citation to its actual source", () => {
  render(<PerplexityCase />)
  click(/Citation 2: Moss/)
  expect(screen.getByRole("region", { name: "Selected passage" })).toHaveTextContent("54 minutes")
  fireEvent.click(screen.getByText("Preview source"))
  expect(screen.getByRole("region", { name: "Selected passage" })).toHaveTextContent("Moss")
})
it("keeps the research corpus scoped, rejects blank input and preserves pronoun context", () => {
  const empty = blank(7)
  expect(send(empty, "  ")).toBe(empty)
  expect(send(empty, "z".repeat(321))).toBe(empty)
  expect(updateLast(empty, { step: 1 })).toBe(empty)
  const turn = research("Kite price", "All sources")
  expect(research("How much is it?", "Pilot logs", turn).documents.map((d) => d.id)).toEqual(["Kite"])
  expect(research("How much is it?", "Team notes", turn).blocked).toBe(true)
  expect(research("比较工具", "Team notes").documents.map((d) => d.id)).toEqual(["budget", "policy"])
  expect(research("data handling", "Pilot logs").blocked).toBe(true)
  expect(research("budget", "All sources").documents).toHaveLength(4)
  expect(research("time", "Pilot logs").documents).toHaveLength(3)
  expect(research("votes", "Pilot logs").documents).toHaveLength(3)
  expect(research("quantum optics", "Team notes").blocked).toBe(false)
  expect(initial().map((t) => pending(t.turns[0]))).toEqual([false, false, false, false])
})
it("returns to the exact citation when two answers quote the same record", () => {
  vi.useFakeTimers()
  render(<PerplexityCase />)
  click("Preview Moss pilot results")
  submit("Moss price")
  advance()
  const latest = screen.getAllByRole("article").at(-1)!
  const citation = within(latest)
    .getAllByRole("button", { name: /Citation 1: Moss/ })
    .at(-1)!
  fireEvent.click(citation)
  click("Back to claim")
  expect(citation).toHaveFocus()
})
