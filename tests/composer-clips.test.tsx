import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { ChatComposer, LimoLocaleProvider } from "../src"

const files = { allowAttachments: true, pasteTextThreshold: 8 }
const paste = (text: string, items: File[] = []) =>
  fireEvent.paste(screen.getByRole("textbox", { name: "Message" }), {
    clipboardData: { files: items, getData: () => text },
  })

it("keeps the draft intact and exposes the exact pasted text for editing before submission", async () => {
  const user = userEvent.setup()
  const send = vi.fn()
  const view = (locale: "en" | "zh-CN") => (
    <LimoLocaleProvider locale={locale}>
      <ChatComposer {...files} value="Inspect" onSend={send} />
    </LimoLocaleProvider>
  )
  const { rerender } = render(view("en"))
  const box = screen.getByRole("textbox")
  box.focus()
  expect(paste("ok")).toBe(true)
  expect(paste("  original\nnotes  ")).toBe(false)
  expect(box).toHaveFocus()
  expect(box).toHaveValue("Inspect")
  await user.click(screen.getByRole("button", { name: /Edit.*1.txt/ }))
  const note = within(screen.getByRole("dialog")).getByRole("textbox")
  expect(note).toHaveValue("  original\nnotes  ")
  await user.clear(note)
  expect(screen.getByRole("button", { name: "Save text" })).toBeDisabled()
  await user.type(note, "Reviewed")
  rerender(view("zh-CN"))
  expect(note).toHaveValue("Reviewed")
  await user.click(screen.getByRole("button", { name: "保存文本" }))
  await user.click(screen.getByRole("button", { name: "发送消息" }))
  expect(send).toHaveBeenCalledOnce()
  const [message, [attachment]] = send.mock.calls[0]
  expect(message).toBe("Inspect")
  expect(attachment).toBeInstanceOf(File)
  expect(attachment.size).toBe(8)
  expect(attachment.type).toBe("text/plain")
  expect(screen.queryByText(/1.txt/)).toBeNull()
})

it("gives consumers first refusal, honors type restrictions and never intercepts ordinary drafts", () => {
  const consume = vi.fn((event: React.ClipboardEvent) => event.preventDefault())
  const send = vi.fn()
  const { rerender } = render(<ChatComposer {...files} onPaste={consume} onSend={send} />)
  expect(paste("private paste")).toBe(false)
  expect(consume).toHaveBeenCalledOnce()
  expect(screen.queryByText(/1.txt/)).toBeNull()
  rerender(<ChatComposer {...files} accept="image/*" onSend={send} />)
  expect(paste("long plain text")).toBe(true)
  rerender(<ChatComposer {...files} disabled onSend={send} />)
  paste("long plain text")
  expect(screen.queryByText(/1.txt/)).toBeNull()
  rerender(<ChatComposer onSend={send} />)
  expect(paste("long plain text")).toBe(true)
})

it("keeps paste and drop order, reports rejected file types and restores focus after removal", async () => {
  const user = userEvent.setup()
  const send = vi.fn()
  render(<ChatComposer {...files} accept="image/*,.txt" onSend={send} />)
  const image = new File(["image"], "a.png", { type: "image/png" })
  const note = new File(["note"], "b.TXT")
  const other = new File(["unrelated"], "c.pdf")
  expect(paste("not a second file", [image])).toBe(false)
  const input = screen.getByRole("textbox")
  expect(fireEvent.drop(input, { dataTransfer: { files: [other, note] } })).toBe(false)
  expect(screen.getByRole("alert")).toHaveTextContent(/type/i)
  expect(screen.queryByText("c.pdf")).toBeNull()
  await user.click(screen.getByRole("button", { name: "Remove a.png" }))
  expect(screen.getByRole("button", { name: "Remove b.TXT" })).toHaveFocus()
  paste("paste one")
  await user.click(screen.getByRole("button", { name: "Send message" }))
  expect(send.mock.calls[0][1][0]).toBe(note)
  expect(send.mock.calls[0][1]).toHaveLength(2)
  expect(input).toHaveFocus()
})

it("uses the same character count for the threshold and the displayed note", () => {
  render(<ChatComposer {...files} onSend={vi.fn()} />)
  expect(paste("👍".repeat(7))).toBe(true)
  expect(paste("👍".repeat(8))).toBe(false)
  expect(screen.getByText("8 characters")).toBeVisible()
})

it("preserves attachments but blocks sending when the host tightens the permitted types", async () => {
  const user = userEvent.setup()
  const send = vi.fn()
  const { rerender } = render(<ChatComposer {...files} defaultValue="Review" onSend={send} />)
  paste("notes to keep")
  rerender(<ChatComposer {...files} accept="image/*" onSend={send} />)
  const button = screen.getByRole("button", { name: "Send message" })
  expect(button).toBeDisabled()
  expect(screen.getByRole("alert")).toHaveTextContent("note-1.txt")
  await user.click(screen.getByRole("button", { name: "Remove note-1.txt" }))
  expect(button).toBeEnabled()
  expect(screen.queryByRole("alert")).toBeNull()
})
