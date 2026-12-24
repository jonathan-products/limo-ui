import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  CodeEditor,
  JsonTreeEditor,
  LimoLocaleProvider,
  RichTextEditor,
  SignaturePad,
} from "@limo-ui/react"

it("localizes code controls while preserving raw source, selection, and caller label", () => {
  const change = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <CodeEditor label="JavaScript" defaultValue="const name = 'Demo'" onValueChange={change} />
    </LimoLocaleProvider>,
  )
  const code = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "JavaScript" })
  code.focus()
  code.setSelectionRange(6, 10)
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <CodeEditor label="JavaScript" defaultValue="const name = 'Demo'" onValueChange={change} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("textbox", { name: "JavaScript" })).toBe(code)
  expect(code.value).toBe("const name = 'Demo'")
  expect(code.selectionStart).toBe(6)
  expect(code.selectionEnd).toBe(10)
  expect(screen.getByRole("group", { name: "代码编辑" })).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "缩进选中内容" }))
  expect(change).toHaveBeenCalledExactlyOnceWith("  const name = 'Demo'")
})

it("retains selected raw JSON path, draft and invalid state when switching languages", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const raw = { settings: { theme: "system", count: 2 } }
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <JsonTreeEditor defaultValue={raw} onValueChange={change} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Edit count" }))
  const draft = screen.getByRole("textbox", { name: "JSON value" })
  await user.clear(draft)
  await user.type(draft, "invalid")
  await user.click(screen.getByRole("button", { name: "Apply value" }))
  expect(screen.getByRole("alert")).toHaveTextContent("Enter valid JSON")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <JsonTreeEditor defaultValue={raw} onValueChange={change} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("list", { name: "JSON 结构" })).toBeVisible()
  expect(screen.getByRole("button", { name: "编辑 count" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("textbox", { name: "JSON 值" })).toBe(draft)
  expect(draft).toHaveValue("invalid")
  expect(screen.getByRole("alert")).toHaveTextContent("请先输入有效的 JSON")
  expect(change).not.toHaveBeenCalled()
  await user.clear(draft)
  await user.type(draft, "4")
  await user.click(screen.getByRole("button", { name: "应用值" }))
  expect(change).toHaveBeenCalledExactlyOnceWith({ settings: { theme: "system", count: 4 } })
})

it("keeps caller rich-text runs and typed signature across locale changes", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <RichTextEditor label="Notes" defaultValue={[{ text: "Raw public note", marks: ["bold"] }]} />
      <SignaturePad onValueChange={change} />
    </LimoLocaleProvider>,
  )
  const editor = screen.getByRole("textbox", { name: "Notes" })
  const pad = screen.getByRole("group", { name: "Signature pad" })
  await user.click(within(pad).getByRole("button", { name: "Type signature" }))
  await user.type(within(pad).getByRole("textbox", { name: "Signature name" }), "Mila")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <RichTextEditor label="Notes" defaultValue={[{ text: "Raw public note", marks: ["bold"] }]} />
      <SignaturePad onValueChange={change} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("textbox", { name: "Notes" })).toBe(editor)
  expect(editor.querySelector("strong")).toHaveTextContent("Raw public note")
  expect(screen.getByRole("group", { name: "文本格式" })).toBeVisible()
  expect(screen.getByRole("button", { name: "加粗" })).toBeVisible()
  expect(screen.getByRole("group", { name: "签名板" })).toBe(pad)
  expect(within(pad).getByRole("textbox", { name: "签名姓名" })).toHaveValue("Mila")
  await user.click(within(pad).getByRole("button", { name: "清除签名" }))
  expect(change).toHaveBeenLastCalledWith({ mode: "typed", name: "" })
})
