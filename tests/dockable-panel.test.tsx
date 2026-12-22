import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createPortal } from "react-dom"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as workspace from "../src/applications/workspace"

const { DockablePanel } = workspace
let workspaceWidth: number

beforeEach(() => {
  workspaceWidth = 800
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, 0, workspaceWidth, 400),
  )
})

afterEach(() => vi.restoreAllMocks())

describe("DockablePanel", () => {
  it("keeps the same input, scroll container and toggle focus across keyboard mode changes", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <DockablePanel label="Inspector" primary={<button>Open document</button>} onModeChange={change}>
        <label>
          Draft <input />
        </label>
      </DockablePanel>,
    )
    const panel = screen.getByRole("complementary", { name: "Inspector" })
    const input = within(panel).getByRole("textbox", { name: "Draft" })
    const body = input.closest(".limo-dockable-body")!
    body.scrollTop = 60
    await user.type(input, "Unsubmitted draft")
    await user.tab({ shift: true })
    await user.tab({ shift: true })
    const toggle = within(panel).getByRole("button", { name: "Dock panel to side" })
    expect(toggle).toHaveFocus()

    await user.keyboard("{Enter}")
    expect(toggle).toHaveAccessibleName("Float panel")
    expect(toggle).toHaveFocus()
    expect(panel).toHaveAttribute("data-mode", "docked")
    expect(within(panel).getByRole("textbox", { name: "Draft" })).toBe(input)
    expect(input).toHaveValue("Unsubmitted draft")
    expect(body.scrollTop).toBe(60)

    await user.keyboard(" ")
    expect(toggle).toHaveFocus()
    expect(panel).toHaveAttribute("data-mode", "floating")
    expect(change.mock.calls).toEqual([["docked"], ["floating"]])
  })

  it("removes portaled panel content when the host closes the panel", () => {
    const view = (open: boolean) => (
      <DockablePanel label="Inspector" primary="Workspace" open={open}>
        {createPortal(<button>Inspector popover action</button>, document.body)}
      </DockablePanel>
    )
    const { rerender } = render(view(true))
    expect(screen.getByRole("button", { name: "Inspector popover action" })).toBeVisible()
    rerender(view(false))
    expect(screen.queryByRole("button", { name: "Inspector popover action" })).not.toBeInTheDocument()
  })

  it("keeps controlled mode until the host applies it and restores it after widening", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const original = (
      <DockablePanel label="Details" primary="Workspace" side="left" mode="floating" onModeChange={change}>
        Draft
      </DockablePanel>
    )
    const { rerender } = render(original)
    const panel = screen.getByRole("complementary", { name: "Details" })
    const toggle = within(panel).getByRole("button", { name: "Dock panel to side" })
    await user.click(toggle)
    expect(change.mock.calls).toEqual([["docked"]])
    expect(panel).toHaveAttribute("data-mode", "floating")

    rerender(
      <DockablePanel label="Details" primary="Workspace" side="left" mode="docked" onModeChange={change}>
        Draft
      </DockablePanel>,
    )
    expect(panel).toHaveAttribute("data-mode", "docked")
    expect(panel.parentElement).toHaveAttribute("data-side", "left")
    workspaceWidth = 300
    act(() => window.dispatchEvent(new Event("resize")))
    expect(panel).toHaveAttribute("data-mode", "floating")
    expect(toggle).toHaveAttribute("aria-disabled", "true")
    expect(toggle).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(change.mock.calls).toEqual([["docked"]])
    workspaceWidth = 800
    act(() => window.dispatchEvent(new Event("resize")))
    expect(panel).toHaveAttribute("data-mode", "docked")
    expect(toggle).toHaveAccessibleName("Float panel")
    expect(toggle).toHaveFocus()
  })

  it("only reports a completed edge drag once across release and capture loss", () => {
    const change = vi.fn()
    const { container } = render(
      <DockablePanel label="Inspector" primary="Workspace" onModeChange={change}>
        Draft
      </DockablePanel>,
    )
    const root = container.firstElementChild!
    const handle = root.querySelector(".limo-dockable-handle")!
    Object.defineProperties(handle, {
      setPointerCapture: { value: vi.fn() },
      hasPointerCapture: { value: () => true },
      releasePointerCapture: { value: vi.fn() },
    })
    const pointer = { pointerId: 14, pointerType: "mouse", isPrimary: true, clientY: 20 }
    fireEvent.pointerDown(handle, { ...pointer, clientX: 620, button: 0 })
    fireEvent.pointerMove(handle, { ...pointer, clientX: 788 })
    expect(root).toHaveAttribute("data-preview")
    fireEvent.keyDown(document, { key: "Escape" })
    fireEvent.pointerUp(handle, { ...pointer, clientX: 788 })
    expect(root).not.toHaveAttribute("data-preview")
    expect(change).not.toHaveBeenCalled()

    fireEvent.pointerDown(handle, { ...pointer, clientX: 620, button: 0 })
    fireEvent.pointerMove(handle, { ...pointer, clientX: 788 })
    fireEvent.pointerUp(handle, { ...pointer, clientX: 788 })
    fireEvent.lostPointerCapture(handle, pointer)
    expect(change.mock.calls).toEqual([["docked"]])
  })

  it("opens and closes without trapping focus, and restores focus to the opener", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <DockablePanel
        defaultOpen={false}
        label="Record"
        closeOnEscape
        onOpenChange={change}
        primary={({ openPanel }) => <button onClick={openPanel}>Open record</button>}
      >
        <label>
          Record note <input />
        </label>
      </DockablePanel>,
    )
    const opener = screen.getByRole("button", { name: "Open record" })
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    await user.click(opener)
    expect(opener).toHaveFocus()
    const panel = screen.getByRole("complementary", { name: "Record" })
    expect(panel).not.toHaveAttribute("aria-modal")
    const note = within(panel).getByRole("textbox", { name: "Record note" })
    await user.click(note)
    await user.keyboard("{Escape}")
    expect(panel).not.toBeVisible()
    expect(opener).toHaveFocus()
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it("respects controlled open state and a descendant that handles Escape", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <DockablePanel label="Inspector" open closeOnEscape primary="Workspace" onOpenChange={change}>
        <input
          aria-label="Search"
          onKeyDown={(event) => event.key === "Escape" && event.preventDefault()}
        />
      </DockablePanel>,
    )
    const panel = screen.getByRole("complementary", { name: "Inspector" })
    const input = within(panel).getByRole("textbox", { name: "Search" })
    fireEvent.keyDown(input, { key: "Escape" })
    expect(change).not.toHaveBeenCalled()
    await user.click(within(panel).getByRole("button", { name: "Close panel" }))
    expect(change.mock.calls).toEqual([[false]])
    expect(panel).toBeVisible()
  })

  it.each([false, true])(
    "focuses and restores the compact sheet opener without native focus (native handler: %s)",
    (native) => {
      workspaceWidth = 320
      render(
        <DockablePanel
          label="Record"
          defaultOpen={false}
          closeOnEscape
          primary={({ openPanel }) => (
            <button
              onClick={native ? undefined : openPanel}
              ref={(button) => {
                if (button && native) button.onclick = openPanel
              }}
            >
              Open record
            </button>
          )}
        >
          <input aria-label="Review note" />
        </DockablePanel>,
      )
      const opener = screen.getByRole("button", { name: "Open record" })
      expect(document.body).toHaveFocus()
      fireEvent.click(opener)
      expect(screen.getByRole("button", { name: "Close panel" })).toHaveFocus()
      const note = screen.getByRole("textbox", { name: "Review note" })
      note.focus()
      fireEvent.keyDown(note, { key: "Escape" })
      expect(screen.queryByRole("complementary", { name: "Record" })).not.toBeInTheDocument()
      expect(opener).toHaveFocus()
    },
  )

  it("returns focus to the primary area if the host closes an initially open panel", () => {
    const view = (open: boolean) => (
      <>
        <button>Outside workspace</button>
        <DockablePanel label="Inspector" open={open} primary={<button>Workspace</button>}>
          <input aria-label="Search" />
        </DockablePanel>
      </>
    )
    const { rerender } = render(view(true))
    screen.getByRole("textbox", { name: "Search" }).focus()
    rerender(view(false))
    expect(screen.getByRole("button", { name: "Workspace" }).parentElement).toHaveFocus()

    rerender(view(true))
    screen.getByRole("textbox", { name: "Search" }).focus()
    const outside = screen.getByRole("button", { name: "Outside workspace" })
    outside.focus()
    rerender(view(false))
    expect(outside).toHaveFocus()
  })

  it("keeps Escape available to the IME during composition", () => {
    const change = vi.fn()
    render(
      <DockablePanel label="Inspector" open closeOnEscape primary="Workspace" onOpenChange={change}>
        <input aria-label="Search" />
      </DockablePanel>,
    )
    const input = screen.getByRole("textbox", { name: "Search" })
    fireEvent.keyDown(input, { key: "Escape", isComposing: true })
    expect(change).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: "Escape" })
    expect(change.mock.calls).toEqual([[false]])
  })

  it("renders useful markup on the server before the workspace can be measured", () => {
    const markup = renderToString(
      <DockablePanel label="Record" primary="Workspace" defaultMode="docked">
        Note
      </DockablePanel>,
    )
    expect(markup).toContain('<aside aria-label="Record"')
    expect(markup).toContain('data-mode="floating"')
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain("Note")
    expect(markup).toContain("Workspace")
  })
})
