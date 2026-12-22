import { initialWorkspace, reduceWorkspace } from "../site/cases/chatgpt/workspace"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { ChatGPTCase } from "../site/cases/chatgpt/ChatGPTCase"

const button = (name: string) => screen.getByRole("button", { name })
const input = () => screen.getByRole("textbox", { name: "Message" })
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
function type(text: string) {
  fireEvent.change(input(), { target: { value: text } })
}
function start(text: string) {
  type(text)
  fireEvent.keyDown(input(), { key: "Enter" })
}

afterEach(() => vi.useRealTimers())

it("stops partial output permanently, then regenerates a single answer", () => {
  vi.useFakeTimers()
  render(<ChatGPTCase />)
  fireEvent.click(button("New chat"))
  expect(input()).toHaveFocus()
  start("A palette for a forest cabin")
  advance(1500)
  const log = screen.getByRole("log")
  expect(log.querySelector("[data-role=assistant] p")?.textContent).toBeTruthy()
  fireEvent.click(button("Stop response"))
  const stopped = log.textContent
  expect(stopped).toContain("Stopped")
  advance(10000)
  expect(log.textContent).toBe(stopped)
  fireEvent.click(button("Regenerate response"))
  advance(10000)
  expect(log.querySelectorAll("[data-role=user]")).toHaveLength(1)
  expect(log.querySelectorAll("[data-role=assistant]")).toHaveLength(1)
  expect(within(log).getByRole("button", { name: "Copy code" })).toBeVisible()
  expect(log.textContent).not.toContain("Stopped")
})

it("keeps drafts separate and cancels pending tools when the conversation changes", () => {
  vi.useFakeTimers()
  render(<ChatGPTCase />)
  type("Keep this draft")
  fireEvent.click(button("New chat"))
  expect(input()).toHaveValue("")
  start("Twilight skies")
  type("Second draft")
  fireEvent.click(button("Coastal color palette"))
  expect(input()).toHaveValue("Keep this draft")
  advance(10000)
  fireEvent.click(button("Twilight skies"))
  expect(input()).toHaveValue("Second draft")
  expect(screen.getByRole("log")).toHaveTextContent("Stopped")
  expect(screen.queryByRole("button", { name: "Copy code" })).toBeNull()
})

it("retains the active conversation when filtered and restores the selection", () => {
  render(<ChatGPTCase />)
  const search = screen.getByRole("searchbox")
  fireEvent.change(search, { target: { value: "no such thread" } })
  expect(screen.getByText("No matching conversations.")).toBeVisible()
  expect(screen.getByRole("log")).toHaveTextContent("Coast")
  fireEvent.keyDown(search, { key: "Escape" })
  expect(button("Coastal color palette")).toHaveAttribute("aria-current", "true")
})

it("retains ratings by reply and keeps unfinished drafts when picking a suggestion", () => {
  render(<ChatGPTCase />)
  fireEvent.click(button("Helpful"))
  fireEvent.click(button("Clay studio identity"))
  expect(button("Helpful")).toHaveAttribute("aria-pressed", "false")
  fireEvent.click(button("Coastal color palette"))
  expect(button("Helpful")).toHaveAttribute("aria-pressed", "true")
  fireEvent.click(button("New chat"))
  type("Keep the heading")
  fireEvent.click(
    within(screen.getByRole("region", { name: "Folio palette assistant" }))
      .getAllByText("Woodland cabin interiors")
      .at(-1)!,
  )
  expect(input()).toHaveValue("Keep the heading\nGive me a forest palette for a cabin rental page.")
})

it("ignores a late tick even after a replacement stream starts", () => {
  const state = initialWorkspace()
  const first = reduceWorkspace(state, { type: "send", prompt: "cabin" })
  const stale = { type: "tick", id: state.sequence } as const
  const stopped = reduceWorkspace(first, { type: "stop" })
  expect(reduceWorkspace(stopped, stale)).toBe(stopped)
  const retry = reduceWorkspace(stopped, { type: "retry" })
  expect(reduceWorkspace(retry, stale)).toBe(retry)
  expect(reduceWorkspace(retry, { type: "send", prompt: "again" })).toBe(retry)
  expect(reduceWorkspace(retry, { type: "retry" })).toBe(retry)
  expect(reduceWorkspace(retry, { type: "open", id: "missing" })).toBe(retry)
  expect(reduceWorkspace(retry, { type: "open", id: retry.current })).toBe(retry)
})

it("matches the fictional notes and exports only the mapped color roles", () => {
  const draft = reduceWorkspace(initialWorkspace(), { type: "open" })
  const json = reduceWorkspace(draft, { type: "format", format: "JSON" })
  const reply = reduceWorkspace(json, { type: "send", prompt: "海风 <a>" })
  const { answer } = reply.threads[0].turns[0]
  expect(JSON.parse(answer.code)).toEqual({
    ink: "#173B50",
    primary: "#478799",
    soft: "#A0C8C4",
    paper: "#F3EAD9",
    accent: "#EE815D",
  })
  expect(answer.palette.name).toBe("Coast")
  expect(reduceWorkspace(draft, { type: "send", prompt: "  " })).toBe(draft)
  expect(reduceWorkspace(draft, { type: "retry" })).toBe(draft)
})

it("handles Home only in the transcript and leaves native editing intact", () => {
  render(<ChatGPTCase />)
  const log = screen.getByRole("log")
  log.scrollTop = 180
  expect(fireEvent.keyDown(input(), { key: "Home" })).toBe(true)
  expect(log.scrollTop).toBe(180)
  fireEvent.keyDown(log, { key: "Home" })
  expect(log.scrollTop).toBe(0)
})
