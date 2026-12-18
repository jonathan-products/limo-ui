import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { RichTextEditor } from "../src/editors/rich-text.js"
import { CodeEditor } from "../src/editors/code.js"
import { JsonTreeEditor } from "../src/editors/json-tree.js"
import { WorkflowCanvas } from "../src/editors/workflow.js"
import { SignaturePad } from "../src/editors/signature.js"

describe("Specialized editors", () => {
  it("displays editable rich text, emits only structured runs and replaces a controlled value", () => {
    const change = vi.fn()
    const { rerender } = render(
      <RichTextEditor
        label="Notes"
        defaultValue={[{ text: "Summary", marks: ["bold"] }]}
        onValueChange={change}
      />,
    )
    const editing = screen.getByRole("textbox", { name: "Notes" })
    expect(editing.querySelector("strong")).toHaveTextContent("Summary")
    const emphasis = document.createElement("em")
    emphasis.textContent = "New"
    editing.replaceChildren(emphasis, document.createTextNode(" summary"))
    fireEvent.input(editing)
    expect(change).toHaveBeenCalledExactlyOnceWith([
      { text: "New", marks: ["italic"] },
      { text: " summary" },
    ])
    rerender(<RichTextEditor label="Notes" value={[{ text: "Replaced" }]} />)
    expect(editing).toHaveTextContent("Replaced")
    expect(editing.querySelector("em")).toBeNull()
  })

  it("indents and unindents selected code while preserving textarea editing", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<CodeEditor label="Script" defaultValue={"first\nsecond"} onValueChange={change} />)
    const code = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Script" })
    code.focus()
    code.setSelectionRange(0, code.value.length)
    await user.click(screen.getByRole("button", { name: "Indent selection" }))
    expect(code).toHaveValue("  first\n  second")
    await user.click(screen.getByRole("button", { name: "Unindent selection" }))
    expect(code).toHaveValue("first\nsecond")
    expect(change.mock.lastCall?.[0]).toBe("first\nsecond")
    expect(code).toHaveFocus()
  })

  it("edits a JSON leaf, rejects malformed source and supports deleting a key", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<JsonTreeEditor defaultValue={{ active: true, nested: { count: 2 } }} onValueChange={change} />)
    await user.click(screen.getByRole("button", { name: "Edit count" }))
    const value = screen.getByRole("textbox", { name: "JSON value" })
    await user.clear(value)
    await user.type(value, "invalid")
    await user.click(screen.getByRole("button", { name: "Apply value" }))
    expect(screen.getByRole("alert")).toHaveTextContent("Enter valid JSON")
    expect(change).not.toHaveBeenCalled()
    await user.clear(value)
    await user.type(value, "4")
    await user.click(screen.getByRole("button", { name: "Apply value" }))
    expect(change).toHaveBeenLastCalledWith({ active: true, nested: { count: 4 } })
    await user.click(screen.getByRole("button", { name: "Remove selected value" }))
    expect(change).toHaveBeenLastCalledWith({ active: true, nested: {} })
  })

  it("moves a workflow node with keys and delegates connecting the selected nodes", async () => {
    const user = userEvent.setup()
    const move = vi.fn()
    const connect = vi.fn()
    render(
      <WorkflowCanvas
        nodes={[
          { id: "prepare", label: "Prepare", x: 20, y: 40 },
          { id: "send", label: "Send", x: 75, y: 60 },
        ]}
        edges={[]}
        onNodeMove={move}
        onConnect={connect}
      />,
    )
    const node = screen.getByRole("button", { name: "Prepare" })
    node.focus()
    await user.keyboard("{ArrowRight}")
    expect(move).toHaveBeenCalledExactlyOnceWith("prepare", { x: 25, y: 40 })
    await user.click(node)
    await user.selectOptions(screen.getByRole("combobox", { name: "Connect to" }), "send")
    await user.click(screen.getByRole("button", { name: "Connect nodes" }))
    expect(connect).toHaveBeenCalledExactlyOnceWith("prepare", "send")
  })

  it("captures a keyboard signature and clears it through a visible action", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<SignaturePad onValueChange={change} />)
    const pad = screen.getByRole("group", { name: "Signature pad" })
    await user.click(within(pad).getByRole("button", { name: "Type signature" }))
    await user.type(within(pad).getByRole("textbox", { name: "Signature name" }), "Mila")
    expect(change).toHaveBeenLastCalledWith({ mode: "typed", name: "Mila" })
    await user.click(within(pad).getByRole("button", { name: "Clear signature" }))
    expect(change).toHaveBeenLastCalledWith({ mode: "typed", name: "" })
  })
})

describe("Editing gestures and lifecycle", () => {
  it.each([
    ["Bold", "strong", "bold"],
    ["Italic", "em", "italic"],
    ["Underline", "u", "underline"],
  ] as const)("applies and removes %s on the selected text", async (button, tag, mark) => {
    const change = vi.fn()
    render(<RichTextEditor label="Notes" defaultValue={[{ text: "Select me" }]} onValueChange={change} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    const format = screen.getByRole("button", { name: button })
    editor.focus()
    function select(node: Node) {
      const range = document.createRange()
      range.selectNodeContents(node)
      const selection = document.getSelection()!
      selection.removeAllRanges()
      selection.addRange(range)
      fireEvent(document, new Event("selectionchange"))
    }
    expect(format).toBeDisabled()
    select(editor.firstChild!)
    fireEvent.mouseDown(format)
    await userEvent.click(format)
    const formatted = editor.querySelector(tag)!
    expect(formatted).toHaveTextContent("Select me")
    expect(change).toHaveBeenLastCalledWith([{ text: "Select me", marks: [mark] }])
    select(formatted.firstChild!)
    await userEvent.click(format)
    expect(change).toHaveBeenLastCalledWith([{ text: "Select me" }])
  })

  it("pastes incoming markup as text and blocks rich-content drops", () => {
    const change = vi.fn()
    render(
      <RichTextEditor label="Notes" defaultValue={[{ text: "Replace this" }]} onValueChange={change} />,
    )
    const editor = screen.getByRole("textbox", { name: "Notes" })
    editor.focus()
    const range = document.createRange()
    range.selectNodeContents(editor)
    const selection = document.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    const text = '<img src="example.invalid" />'
    fireEvent.paste(editor, { clipboardData: { getData: () => text } })
    expect(editor).toHaveTextContent(text)
    expect(editor.querySelector("img")).toBeNull()
    expect(change).toHaveBeenLastCalledWith([{ text }])
    expect(fireEvent.drop(editor)).toBe(false)
  })

  it("uses Alt-brackets for indentation without swallowing native Tab", () => {
    const change = vi.fn()
    render(<CodeEditor label="Script" defaultValue={"\t code"} onValueChange={change} />)
    const editor = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Script" })
    editor.focus()
    editor.setSelectionRange(0, editor.value.length)
    expect(fireEvent.keyDown(editor, { key: "Tab" })).toBe(true)
    expect(fireEvent.keyDown(editor, { key: "[", altKey: true })).toBe(false)
    expect(change).toHaveBeenLastCalledWith(" code")
    expect(fireEvent.keyDown(editor, { key: "]", altKey: true })).toBe(false)
    expect(change).toHaveBeenLastCalledWith("   code")
  })

  it("drops a cancelled workflow drag, then commits the next completed pointer move", () => {
    const move = vi.fn()
    render(
      <WorkflowCanvas
        nodes={[{ id: "note", label: "Notes", x: 20, y: 30 }]}
        edges={[]}
        onNodeMove={move}
      />,
    )
    const canvas = screen.getByRole("group", { name: "Workflow canvas" })
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(box(200, 100))
    const note = screen.getByRole("button", { name: "Notes" })
    const point = { pointerId: 1, isPrimary: true, button: 0, clientX: 40, clientY: 30 }
    const moved = { ...point, clientX: 90, clientY: 50 }
    fireEvent.pointerDown(note, point)
    fireEvent.pointerMove(note, moved)
    expect(note).toHaveStyle({ left: "45%", top: "50%" })
    fireEvent.pointerCancel(note, moved)
    expect(note).toHaveStyle({ left: "20%", top: "30%" })
    expect(move).not.toHaveBeenCalled()
    fireEvent.pointerDown(note, point)
    fireEvent.pointerMove(note, { ...moved, pointerId: 2 })
    expect(note).toHaveStyle({ left: "20%", top: "30%" })
    fireEvent.pointerMove(note, moved)
    fireEvent.pointerUp(note, moved)
    expect(move).toHaveBeenCalledExactlyOnceWith("note", { x: 45, y: 50 })
  })

  it("ignores a cancelled signature stroke and undoes a completed stroke", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<SignaturePad onValueChange={change} />)
    const drawing = screen.getByRole("img", { name: "Drawing area" })
    vi.spyOn(drawing, "getBoundingClientRect").mockReturnValue(box(300, 100))
    const point = { pointerId: 1, isPrimary: true, button: 0, clientX: 15, clientY: 20 }
    const moved = { ...point, clientX: 60, clientY: 50 }
    fireEvent.pointerDown(drawing, point)
    fireEvent.pointerMove(drawing, moved)
    expect(drawing.querySelector("polyline")).not.toBeNull()
    fireEvent.lostPointerCapture(drawing, moved)
    expect(drawing.querySelector("polyline")).toBeNull()
    expect(change).not.toHaveBeenCalled()
    fireEvent.pointerDown(drawing, point)
    fireEvent.pointerMove(drawing, moved)
    fireEvent.pointerUp(drawing, moved)
    expect(change).toHaveBeenCalledOnce()
    expect(change.mock.lastCall?.[0]).toEqual({
      mode: "drawn",
      strokes: [
        [
          { x: 15, y: 20 },
          { x: 60, y: 50 },
          { x: 60, y: 50 },
        ],
      ],
    })
    await user.click(screen.getByRole("button", { name: "Undo stroke" }))
    expect(change).toHaveBeenLastCalledWith({ mode: "drawn", strokes: [] })
    expect(drawing.querySelector("polyline")).toBeNull()
  })
})

function box(width: number, height: number) {
  return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height, toJSON: () => ({}) }
}
