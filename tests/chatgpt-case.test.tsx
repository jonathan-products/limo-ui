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

it("keeps the selected tool while its output arrives and can return to the original notes", () => {
  vi.useFakeTimers()
  render(<ChatGPTCase />)
  start("Coastal journal")
  fireEvent.click(button("1 of 2 · Searching notes…"))
  const details = screen.getByRole("region", { name: "Tool calls" })
  const build = within(details).getByRole("button", { name: /Build tokens/ })
  fireEvent.click(build)
  expect(details).toHaveTextContent("No output")
  advance(10000)
  expect(build).toHaveAttribute("aria-pressed", "true")
  expect(within(details).getByLabelText("Tool output")).toHaveTextContent("--ink: #173B50")
  fireEvent.click(within(details).getByRole("button", { name: /Search notes/ }))
  expect(within(details).getByLabelText("Tool input")).toHaveTextContent("Coastal journal")
  expect(within(details).getByLabelText("Tool output")).toHaveTextContent(/past the breakers\.$/)
})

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
  fireEvent.click(button("Search chats"))
  const search = screen.getByRole("searchbox")
  fireEvent.change(search, { target: { value: "no such thread" } })
  expect(screen.getByText("No matching conversations.")).toBeVisible()
  expect(screen.getByRole("log", { hidden: true })).toHaveTextContent("Coast")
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

it("finds a thread from its answer and returns to grouped history", () => {
  render(<ChatGPTCase />)
  expect(screen.getByText("Yesterday")).toBeVisible()
  fireEvent.click(button("Search chats"))
  const search = screen.getByRole("searchbox")
  fireEvent.change(search, { target: { value: "cedar" } })
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Woodland cabin interiors" }),
  )
  expect(screen.getByRole("log", { hidden: true })).toHaveTextContent("fir green")
})

it("offers an applied preview and the matching source without replacing the answer", () => {
  render(<ChatGPTCase />)
  expect(screen.getByRole("img", { name: "Coast palette preview" })).toBeVisible()
  fireEvent.click(button("Code"))
  expect(screen.getByLabelText("CSS code")).toHaveTextContent("--ink: #173B50")
  fireEvent.click(button("Preview"))
  expect(button("Preview")).toHaveAttribute("aria-pressed", "true")
})

it("reads only six-digit hex values from a bounded local palette file", async () => {
  const { readPalette } = await import("../site/cases/chatgpt/palettes")
  await expect(readPalette(new File(["#1234567 #ffffff #ABCDEF #FFFFFF"], "print.css"))).resolves.toEqual({
    name: "print.css",
    values: ["#FFFFFF", "#ABCDEF"],
  })
  await expect(readPalette(new File(["<html>"], "x.html"))).rejects.toThrow(/CSS/)
  await expect(readPalette(new File(["bad"], "x.txt"))).rejects.toThrow(/hex/)
  await expect(readPalette(new File(["x".repeat(32769)], "x.css"))).rejects.toThrow(/32/)
})

it("keeps an imported accent with its draft and through regeneration", () => {
  const state = initialWorkspace()
  const attached = reduceWorkspace(state, {
    type: "attach",
    file: { name: "brand.css", values: ["#00AAEE"] },
  })
  const sent = reduceWorkspace(attached, { type: "send", prompt: "forest" })
  expect(sent.threads[0].file).toBeUndefined()
  const retry = reduceWorkspace(reduceWorkspace(sent, { type: "stop" }), { type: "retry" })
  expect(retry.threads[0].turns.at(-1)?.answer.code).toContain("--accent: #00AAEE")
})

it("protects the pending attachment and ignores a file from another conversation", async () => {
  let resolveRead!: (value: string) => void
  const file = new File(["#AABBCC"], "a.css")
  vi.spyOn(file, "text").mockReturnValue(
    new Promise((resolve) => {
      resolveRead = resolve
    }),
  )
  render(<ChatGPTCase />)
  type("First draft")
  fireEvent.change(screen.getByLabelText("Palette file"), { target: { files: [file] } })
  expect(button("Send message")).toBeDisabled()
  fireEvent.click(button("Clay studio identity"))
  expect(input()).toBeEnabled()
  type("Stay here")
  await act(async () => {
    resolveRead("#AABBCC")
  })
  expect(input()).toHaveValue("Stay here")
  expect(screen.queryByText("a.css")).toBeNull()
})

it("returns keyboard focus after sidebar toggles and restores the selected code view", () => {
  render(<ChatGPTCase />)
  fireEvent.click(button("Hide sidebar"))
  expect(button("Show sidebar")).toHaveFocus()
  fireEvent.click(button("Show sidebar"))
  expect(button("Hide sidebar")).toHaveFocus()
  fireEvent.click(button("Code"))
  fireEvent.click(button("Clay studio identity"))
  fireEvent.click(button("Coastal color palette"))
  expect(button("Code")).toHaveAttribute("aria-pressed", "true")
})

it("uses the selected local file, discloses invalid replacements and allows removal", async () => {
  render(<ChatGPTCase />)
  const attach = async (value: string) => {
    const file = new File([value], "sample.css")
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Palette file"), { target: { files: [file] } })
    })
  }
  await attach("--brand: #123456")
  expect(input()).toHaveValue("Build a palette from these colors.")
  await attach("invalid")
  expect(screen.getByRole("alert")).toHaveTextContent("Still attached: sample.css")
  fireEvent.click(button("Dismiss error"))
  fireEvent.click(button("Remove palette"))
  expect(screen.queryByText("sample.css")).toBeNull()
  await attach("--brand: #123456")
  vi.useFakeTimers()
  fireEvent.click(button("Send message"))
  advance(10000)
  expect(button("Copy Accent #123456")).toBeVisible()
  expect(button("Color source")).toBeVisible()
})

it("matches source excerpts by keyboard shortcut and opens the first result", () => {
  render(<ChatGPTCase />)
  fireEvent.keyDown(input(), { key: "k", metaKey: true })
  const field = screen.getByRole("searchbox")
  fireEvent.input(field, { target: { value: "cedar" } })
  expect(within(screen.getByRole("dialog")).getByText(/….*cedar/)).toBeVisible()
  fireEvent.keyDown(field, { key: "Enter" })
  expect(screen.getByRole("log", { hidden: true })).toHaveTextContent("fir green")
})
