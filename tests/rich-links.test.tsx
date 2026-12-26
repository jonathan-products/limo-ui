import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { RichTextEditor, type RichTextRun } from "../src/editors/rich-text"

const note = [{ text: "View " }, { text: "this", marks: ["bold"] }, { text: " file" }] as const
const href = "https://example.com/tasks"
function select() {
  const editor = screen.getByRole("textbox", { name: "Notes" })
  editor.focus()
  const range = document.createRange()
  range.setStart(editor.firstChild!, 2)
  range.setEnd(editor.lastChild!, 3)
  document.getSelection()!.removeAllRanges()
  document.getSelection()!.addRange(range)
  fireEvent(document, new Event("selectionchange"))
  return editor
}
it("restores partial cross-mark selections, refuses unsafe URLs and unlinks without losing emphasis", async () => {
  const user = userEvent.setup()
  const changed = vi.fn()
  render(<RichTextEditor label="Notes" defaultValue={note} onValueChange={changed} />)
  const editor = select()
  await user.click(screen.getByRole("button", { name: "Link" }))
  const address = () => screen.getByRole("textbox", { name: "Link address" })
  expect(address()).toHaveFocus()
  await user.type(address(), "javascript:alert(1){Enter}")
  expect(address()).toHaveAttribute("aria-invalid", "true")
  await user.keyboard("{Escape}")
  expect(document.getSelection()?.toString()).toBe("ew this fi")
  expect(editor).toHaveFocus()
  expect(changed).not.toHaveBeenCalled()
  fireEvent.keyDown(editor, { key: "k", metaKey: true })
  await user.type(address(), href + "{Enter}")
  const link = screen.getByRole("link", { name: "ew this fi" })
  expect(link).toHaveAttribute("href", href)
  expect(link.querySelector("strong")).toHaveTextContent("this")
  expect(changed).toHaveBeenCalledTimes(1)
  await user.click(link)
  expect(address()).toHaveValue(href)
  await user.click(screen.getByRole("button", { name: "Remove link" }))
  expect(screen.queryByRole("link")).toBeNull()
  expect(editor.querySelector("strong")).toHaveTextContent("this")
  expect(editor).toHaveTextContent("View this file")
  expect(changed).toHaveBeenCalledTimes(2)
})
it("does not activate invalid or credentialed URLs supplied by the host", () => {
  const data = ["javascript:void(0)", "https://x:y@example.com", "//example.com", "https://a\n.test", href]
  render(<RichTextEditor label="Notes" readOnly value={data.map((href) => ({ text: href, href }))} />)
  expect(screen.getAllByRole("link")).toHaveLength(1)
  expect(screen.getByRole("link")).toHaveAttribute("href", href)
})
it("leaves a controlled veto intact and invalidates a pending edit after external replacement", async () => {
  const user = userEvent.setup()
  const changed = vi.fn()
  const renderNote = (value: readonly RichTextRun[]) => (
    <RichTextEditor label="Notes" value={value} onValueChange={changed} />
  )
  const { rerender } = render(renderNote(note))
  fireEvent.keyDown(select(), { key: "k", ctrlKey: true })
  await user.keyboard(href + "{Enter}")
  expect(changed).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("link")).toBeNull()
  fireEvent.keyDown(select(), { key: "k", ctrlKey: true })
  rerender(renderNote([{ text: "Updated" }]))
  expect(screen.queryByRole("textbox", { name: "Link address" })).toBeNull()
  expect(screen.getByRole("textbox")).toHaveTextContent("Updated")
})

it("keeps a pending URL through equivalent host values with a different shape", async () => {
  const user = userEvent.setup()
  const note = (value: readonly RichTextRun[]) => <RichTextEditor label="Notes" value={value} />
  const { rerender } = render(
    note([
      { href, marks: ["italic", "bold"], text: "Release" },
      { text: " notes", marks: [] },
    ]),
  )
  await user.click(screen.getByRole("link"))
  const field = screen.getByRole("textbox", { name: "Link address" })
  await user.clear(field)
  await user.type(field, "https://example.org/proposal")
  rerender(note([{ href, marks: ["bold", "italic"], text: "Release" }, { text: " notes" }]))
  expect(screen.getByRole("textbox", { name: "Link address" })).toHaveValue("https://example.org/proposal")
  expect(field).toHaveFocus()
})
