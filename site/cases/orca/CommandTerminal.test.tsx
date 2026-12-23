import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { beforeEach, expect, it, vi } from "vitest"
import { CommandTerminal, type TerminalLine } from "./CommandTerminal"

const lines: readonly TerminalLine[] = [
  { text: "state", tone: "command" },
  { text: "Ready", tone: "success" },
  { text: "verify", tone: "command" },
  { text: "No fixture", tone: "error" },
]
const props = {
  label: "Console",
  prompt: "coast",
  lines,
  commands: ["state", "verify"],
  onSubmit: vi.fn(),
}

beforeEach(() => {
  props.onSubmit.mockClear()
})

function TestPanel({ disabled = false }: { disabled?: boolean }) {
  const [value, set] = useState("")
  return <CommandTerminal {...props} value={value} onValueChange={set} disabled={disabled} />
}

function field() {
  return screen.getByRole("textbox", { name: "Console" })
}

function type(text: string) {
  fireEvent.change(field(), { target: { value: text } })
}

function key(key: string, more = {}) {
  fireEvent.keyDown(field(), { key, ...more })
}

it("emits plain text once for Enter, a button or a suggestion without interpreting markup", () => {
  render(<TestPanel />)
  const submit = screen.getByRole("button", { name: "Run command" })
  type("  ")
  expect(submit).toBeDisabled()
  key("Enter")
  type(" verify ")
  key("Enter", { isComposing: true })
  key("Enter", { keyCode: 229 })
  expect(props.onSubmit).not.toHaveBeenCalled()
  key("Enter")
  expect(field()).toHaveValue("")
  type("<button>unsafe</button>")
  fireEvent.click(submit)
  type("draft")
  fireEvent.click(screen.getByRole("button", { name: "state" }))
  expect(props.onSubmit.mock.calls).toEqual([["verify"], ["<button>unsafe</button>"], ["state"]])
  expect(field()).toHaveValue("")
  expect(field()).toHaveFocus()
})

it("walks command lines only and restores the pending draft on Down", () => {
  render(<TestPanel />)
  type("typing")
  key("ArrowDown")
  expect(field()).toHaveValue("typing")
  key("ArrowUp")
  expect(field()).toHaveValue("verify")
  key("ArrowUp")
  key("ArrowUp")
  expect(field()).toHaveValue("state")
  key("ArrowDown")
  expect(field()).toHaveValue("verify")
  key("ArrowDown")
  expect(field()).toHaveValue("typing")
  key("ArrowUp")
  type("corrected")
  key("ArrowUp")
  key("ArrowDown")
  expect(field()).toHaveValue("corrected")
})

it("leaves an offline transcript readable while disabling every command", () => {
  render(<TestPanel disabled />)
  expect(screen.getByRole("log")).toHaveTextContent("No fixture")
  expect(field()).toBeDisabled()
  for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled()
  key("ArrowUp")
  expect(field()).toHaveValue("")
})

it("renders an empty log and literal text without a shell, history or suggestion controls", () => {
  const panel = (lines: TerminalLine[]) => (
    <CommandTerminal {...props} lines={lines} commands={[]} value="x" onValueChange={vi.fn()} />
  )
  const { rerender } = render(panel([]))
  expect(screen.getByRole("log")).toHaveTextContent("No output yet")
  key("ArrowUp")
  key("Tab")
  expect(screen.queryByRole("group")).toBeNull()
  rerender(panel([{ text: "<a>world</a>" }]))
  expect(screen.getByRole("log")).toHaveTextContent("<a>world</a>")
  expect(screen.queryByRole("link")).toBeNull()
})

it("follows new output only while near the bottom and rejoins on submission", () => {
  const panel = (count: number) => (
    <CommandTerminal {...props} lines={lines.slice(0, count)} value="state" onValueChange={vi.fn()} />
  )
  const { rerender } = render(panel(1))
  const log = screen.getByRole("log", { name: "Console output" })
  Object.defineProperties(log, {
    clientHeight: { value: 100 },
    scrollHeight: { get: () => log.childElementCount * 100 },
  })
  rerender(panel(2))
  expect(log.scrollTop).toBe(100)
  fireEvent.scroll(log, { target: { scrollTop: 0 } })
  rerender(panel(3))
  expect(log.scrollTop).toBe(0)
  fireEvent.scroll(log, { target: { scrollTop: 199 } })
  rerender(panel(4))
  expect(log.scrollTop).toBe(300)
  fireEvent.scroll(log, { target: { scrollTop: 10 } })
  key("Enter")
  expect(log.scrollTop).toBe(300)
})

it("still follows content changes without resize observation", () => {
  vi.stubGlobal("ResizeObserver", undefined)
  try {
    const panel = (lines: readonly TerminalLine[]) => (
      <CommandTerminal {...props} lines={lines} value="" onValueChange={vi.fn()} />
    )
    const { rerender } = render(panel([]))
    const log = screen.getByRole("log")
    Object.defineProperties(log, { clientHeight: { value: 100 }, scrollHeight: { value: 180 } })
    rerender(panel(lines))
    expect(log.scrollTop).toBe(80)
  } finally {
    vi.unstubAllGlobals()
  }
})
