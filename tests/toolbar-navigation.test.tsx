import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ToggleGroup, Toolbar, ToolbarButton } from "../src/foundations/navigation"

const button = (name: string) => screen.getByRole("button", { name })

describe("keyboard command groups", () => {
  it("follows the visual direction without changing the active tool or adding tab stops", async () => {
    const user = userEvent.setup()
    const activate = vi.fn()
    const view = (dir?: "ltr" | "rtl") => (
      <div dir="rtl">
        <Toolbar aria-label="Photo tools" dir={dir}>
          <ToolbarButton aria-pressed>Original</ToolbarButton>
          <ToolbarButton loading>Saving</ToolbarButton>
          <ToolbarButton onClick={activate}>Rotate</ToolbarButton>
          <ToolbarButton>Mirror</ToolbarButton>
        </Toolbar>
        <button>Done</button>
      </div>
    )
    const { rerender } = render(view())
    await user.tab()
    expect(button("Original")).toHaveFocus()
    await user.keyboard("{ArrowLeft}")
    expect(button("Rotate")).toHaveFocus()
    expect(activate).not.toHaveBeenCalled()
    expect(button("Original")).toHaveAttribute("aria-pressed", "true")
    rerender(view("ltr"))
    await user.keyboard("{ArrowLeft}")
    expect(button("Original")).toHaveFocus()
    await user.keyboard("{ArrowRight}{Enter}")
    expect(activate).toHaveBeenCalledOnce()
    await user.tab()
    expect(button("Done")).toHaveFocus()
    await user.tab({ shift: true })
    expect(button("Rotate")).toHaveFocus()
  })

  it("jumps to enabled boundaries on a vertical toolbar and respects a non-looping end", async () => {
    const user = userEvent.setup()
    render(
      <Toolbar aria-label="History" orientation="vertical" loopFocus={false} dir="rtl">
        <ToolbarButton disabled>Previous version</ToolbarButton>
        <ToolbarButton>Undo</ToolbarButton>
        <ToolbarButton>Redo</ToolbarButton>
        <ToolbarButton>Restore</ToolbarButton>
        <ToolbarButton loading>Sync</ToolbarButton>
      </Toolbar>,
    )
    await user.tab()
    expect(button("Undo")).toHaveFocus()
    await user.keyboard("{End}")
    expect(button("Restore")).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(button("Restore")).toHaveFocus()
    await user.keyboard("{ArrowUp}")
    expect(button("Redo")).toHaveFocus()
    await user.keyboard("{Home}")
    expect(button("Undo")).toHaveFocus()
    await user.keyboard("{Shift>}{End}{/Shift}")
    expect(button("Undo")).toHaveFocus()
  })

  it("leaves caller-cancelled keys and the native caret alone", async () => {
    const user = userEvent.setup()
    render(
      <Toolbar
        aria-label="Edit"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "End") event.preventDefault()
        }}
      >
        <ToolbarButton>Before</ToolbarButton>
        <input aria-label="Caption" defaultValue="Lake" />
        <ToolbarButton>After</ToolbarButton>
      </Toolbar>,
    )
    await user.tab()
    await user.keyboard("{ArrowRight}{End}")
    expect(button("Before")).toHaveFocus()
    const caption = screen.getByRole<HTMLInputElement>("textbox")
    await user.click(caption)
    await user.keyboard("{Home}{ArrowLeft}")
    expect(caption).toHaveFocus()
    expect(caption.selectionStart).toBe(0)
  })

  it("can leave a composed Base UI link or input without trapping the roving stop", async () => {
    const user = userEvent.setup()
    render(
      <Toolbar aria-label="File">
        <ToolbarButton>New</ToolbarButton>
        <BaseToolbar.Link href="#guide">Guide</BaseToolbar.Link>
        <BaseToolbar.Input aria-label="Filter" defaultValue="Lake" />
        <ToolbarButton>Save</ToolbarButton>
      </Toolbar>,
    )
    await user.tab()
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("link")).toHaveFocus()
    await user.keyboard("{ArrowRight}")
    const field = screen.getByRole<HTMLInputElement>("textbox")
    expect(field).toHaveFocus()
    await user.keyboard("{Home}{ArrowRight}")
    expect(field.selectionStart).toBe(1)
    await user.keyboard("{End}{ArrowRight}")
    expect(button("Save")).toHaveFocus()
  })

  it("keeps nested toggle commands in the toolbar and standalone toggles in their own RTL group", async () => {
    const user = userEvent.setup()
    const options = ["Bold", "Italic", "Underline"].map((label) => ({ value: label, label }))
    render(
      <div dir="rtl">
        <Toolbar aria-label="Edit">
          <ToolbarButton>Copy</ToolbarButton>
          <ToggleGroup aria-label="Text" options={options} defaultValue={["Bold"]} multiple />
        </Toolbar>
        <ToggleGroup
          aria-label="Alignment"
          options={["Start", "Center", "End"].map((label) => ({ value: label, label }))}
        />
      </div>,
    )
    await user.tab()
    await user.keyboard("{End}")
    expect(button("Underline")).toHaveFocus()
    expect(button("Bold")).toHaveAttribute("aria-pressed", "true")
    await user.keyboard("{Home}")
    expect(button("Copy")).toHaveFocus()
    await user.tab()
    expect(button("Start")).toHaveFocus()
    await user.keyboard("{ArrowLeft}")
    expect(button("Center")).toHaveFocus()
    expect(button("Center")).toHaveAttribute("aria-pressed", "false")
  })
})
