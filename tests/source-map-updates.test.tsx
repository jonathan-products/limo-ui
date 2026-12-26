import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { LimoLocaleProvider } from "../src/locale"
import sourceMapCss from "../src/ai/source-map.css?raw"
import { expect, it, vi } from "vitest"
import {
  SourceMap,
  type SourceMapField,
} from "../src/ai/SourceMap"
import { fields, fieldOption, source } from "./source-map-fixtures"

it("locates the selected source span when loading finishes without a selection change", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const bounds = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("limo-source-map-source")) return rect(0, 100)
    if (this.tagName === "MARK") return rect(150, 170)
    return rect(20, 40)
  })
  const previous = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo")
  const sourceScroll = vi.fn()
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    writable: true,
    value: function (this: HTMLElement) {
      if (this.classList.contains("limo-source-map-source")) sourceScroll()
    },
  })
  try {
    const rows = [{ id: "a", label: "A", value: "Hello", spans: [{ start: 0, end: 5 }] }]
    const view = (loading: boolean) => <SourceMap sourceText="Hello" fields={rows} selectedFieldId="a" loading={loading} />
    const { rerender } = render(view(true))
    expect(screen.getByText("Loading source map…")).toBeVisible()
    rerender(view(false))
    expect(screen.getByRole("button", { name: "Source span for A: Hello" })).toBeVisible()
    expect(sourceScroll).toHaveBeenCalledOnce()
  } finally {
    bounds.mockRestore()
    if (previous) Object.defineProperty(HTMLElement.prototype, "scrollTo", previous)
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollTo")
  }
})

it("separately marks hover and selection on the same source range", () => {
  const rows = [
    { id: "a", label: "A", value: "Hello", spans: [{ start: 0, end: 5 }] },
    { id: "b", label: "B", value: "Hello", spans: [{ start: 0, end: 5 }] },
  ]
  render(<SourceMap sourceText="Hello" fields={rows} selectedFieldId="a" />)
  const mark = screen.getByRole("button", { name: "Source span for A, B: Hello" })
  const other = fieldOption(/^B/).closest(".limo-source-map-field")!
  expect(mark).toHaveAttribute("data-selected", "true")
  expect(mark).not.toHaveAttribute("data-hovered")
  fireEvent.mouseEnter(other)
  expect(mark).toHaveAttribute("data-selected", "true")
  expect(mark).toHaveAttribute("data-hovered", "true")
  fireEvent.mouseLeave(other)
  expect(mark).toHaveAttribute("data-selected", "true")
  expect(mark).not.toHaveAttribute("data-hovered")
})

it("distinguishes a selected row from another hovered row without losing review markers", () => {
  const style = document.createElement("style")
  style.textContent = sourceMapCss
  document.head.append(style)
  try {
    const rows: SourceMapField[] = [
      { id: "a", label: "A", value: "Hello", reviewStatus: "verified", spans: [{ start: 0, end: 5 }] },
      { id: "b", label: "B", value: "Hello", reviewStatus: "flagged", spans: [{ start: 0, end: 5 }] },
    ]
    render(<SourceMap sourceText="Hello" fields={rows} selectedFieldId="a" />)
    const selected = fieldOption(/^A/).closest(".limo-source-map-field") as HTMLElement
    const hovered = fieldOption(/^B/).closest(".limo-source-map-field") as HTMLElement
    const selectedReview = getComputedStyle(selected).boxShadow
    const hoveredReview = getComputedStyle(hovered).boxShadow
    fireEvent.mouseEnter(hovered)
    expect(selected).toHaveAttribute("data-selected", "true")
    expect(hovered).toHaveAttribute("data-hovered", "true")
    expect(getComputedStyle(selected).outlineStyle).toBe("solid")
    expect(getComputedStyle(hovered).outlineStyle).not.toBe("solid")
    expect(getComputedStyle(selected).boxShadow).toBe(selectedReview)
    expect(getComputedStyle(hovered).boxShadow).toBe(hoveredReview)
    expect(selectedReview).toContain("inset")
    expect(hoveredReview).toContain("inset")
  } finally {
    style.remove()
  }
})

it("keeps a source document available when no extracted fields exist", () => {
  render(<SourceMap sourceText="Original text" fields={[]} />)
  expect(screen.getByRole("region", { name: "Source document" })).toHaveTextContent("Original text")
  expect(screen.getByText("No extracted fields yet.")).toBeVisible()
  expect(screen.queryByText("Nothing to review")).toBeNull()
})

it("hydrates a block empty message without replacing server markup", async () => {
  const view = (
    <SourceMap
      sourceText="Original text"
      fields={[]}
      emptyMessage={<div data-testid="empty-block"><strong>Awaiting fields</strong><p>Try another source.</p></div>}
    />
  )
  const container = document.createElement("div")
  document.body.append(container)
  const onRecoverableError = vi.fn()
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
  let root: Root | undefined
  try {
    container.innerHTML = renderToString(view)
    const serverNode = within(container).getByTestId("empty-block")
    await act(async () => { root = hydrateRoot(container, view, { onRecoverableError }) })
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    expect(within(container).getByTestId("empty-block")).toBe(serverNode)
    expect(within(container).getByRole("region", { name: "Source document" })).toHaveTextContent("Original text")
  } finally {
    await act(async () => root?.unmount())
    consoleError.mockRestore()
    container.remove()
  }
}, 20000)

it("names each field action distinctly in English and Chinese", () => {
  const verify = vi.fn(), flag = vi.fn(), correct = vi.fn(), revert = vi.fn()
  const rows = (labels: string[]): SourceMapField[] => labels.map((label, index) => ({
    id: String(index), label, value: `Original ${index}`, correctedValue: `Corrected ${index}`,
  }))
  const callbacks = { onVerify: verify, onFlag: flag, onCorrectField: correct, onRevertField: revert }
  const { rerender } = render(<LimoLocaleProvider locale="en"><SourceMap key="en" sourceText="" fields={rows(["Vendor", "Invoice"])} {...callbacks} /></LimoLocaleProvider>)
  for (const label of ["Vendor", "Invoice"]) {
    for (const action of ["Verify", "Flag", "Edit", "Revert"]) {
      expect(screen.getByRole("button", { name: `${action} ${label}` })).toBeVisible()
    }
  }
  fireEvent.click(screen.getByRole("button", { name: "Verify Invoice" }))
  fireEvent.click(screen.getByRole("button", { name: "Flag Vendor" }))
  fireEvent.click(screen.getByRole("button", { name: "Revert Invoice" }))
  expect(verify).toHaveBeenCalledExactlyOnceWith("1")
  expect(flag).toHaveBeenCalledExactlyOnceWith("0")
  expect(revert).toHaveBeenCalledExactlyOnceWith("1")
  fireEvent.click(screen.getByRole("button", { name: "Edit Vendor" }))
  expect(screen.getByRole("textbox", { name: "Correct Vendor" })).toBeVisible()

  rerender(<LimoLocaleProvider locale="zh-CN"><SourceMap key="zh" sourceText="" fields={rows(["供应商", "发票"])} {...callbacks} /></LimoLocaleProvider>)
  for (const label of ["供应商", "发票"]) {
    for (const action of ["核验", "标记", "编辑", "撤销修正"]) {
      expect(screen.getByRole("button", { name: `${action}${label}` })).toBeVisible()
    }
  }
  fireEvent.click(screen.getByRole("button", { name: "编辑发票" }))
  expect(screen.getByRole("textbox", { name: "修正发票" })).toBeVisible()
})

it("does not present malformed partial ranges as verified source evidence", () => {
  const malformed: SourceMapField[] = [
    { id: "negative", label: "Negative", value: "H", spans: [{ start: -4, end: 1 }] },
    { id: "fraction", label: "Fraction", value: "el", spans: [{ start: 1.5, end: 3 }] },
    { id: "past-end", label: "Past end", value: "lo", spans: [{ start: 3, end: 8 }] },
    { id: "valid", label: "Valid", value: "Hello", spans: [{ start: 0, end: 5 }] },
  ]
  const { rerender } = render(<SourceMap sourceText="Hello" fields={malformed} />)
  const sourcePane = screen.getByRole("region", { name: "Source document" })
  expect(within(sourcePane).getByRole("button", { name: "Source span for Valid: Hello" })).toBeVisible()
  for (const label of ["Negative", "Fraction", "Past end"]) {
    expect(within(fieldOption(new RegExp(`^${label}`))).getByText("Not in input")).toBeVisible()
    expect(within(sourcePane).queryByRole("button", { name: new RegExp(`Source span for .*${label}`) })).toBeNull()
  }
  rerender(<SourceMap sourceText="Hell" fields={malformed} />)
  expect(within(fieldOption(/^Valid/)).getByText("Not in input")).toBeVisible()
})

it("does not expose interactive source spans for fields not yet revealed while streaming", () => {
  render(<SourceMap sourceText="Hello" fields={[{ id: "future", label: "Future", value: "Hello", spans: [{ start: 0, end: 5 }] }]} selectedFieldId="future" streaming />)
  expect(screen.queryByRole("button", { name: /^Future/ })).toBeNull()
  expect(screen.queryByRole("button", { name: /Source span for Future/ })).toBeNull()
  expect(screen.queryByText(/Future has no source span/)).toBeNull()
  expect(screen.getByRole("region", { name: "Source document" })).toHaveTextContent("Hello")
})

it("makes reveal progress while fields keep arriving faster than the reveal interval", () => {
  vi.useFakeTimers()
  try {
    const streamed = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `f${i}`, label: `Field ${i}`, value: "x", spans: [{ start: 0, end: 1 }] }))
    const { rerender } = render(<SourceMap sourceText="x" fields={streamed(1)} streaming />)
    for (let n = 2; n <= 5; n++) {
      act(() => { vi.advanceTimersByTime(100) })
      rerender(<SourceMap sourceText="x" fields={streamed(n)} streaming />)
    }
    expect(screen.getByRole("button", { name: /^Field 0/ })).toBeVisible()
    expect(screen.queryByRole("button", { name: /Source span for .*Field 4/ })).toBeNull()
  } finally { vi.useRealTimers() }
})

it("discards a stale draft when the document or correction permission changes", async () => {
  const user = userEvent.setup()
  const onCorrectField = vi.fn()
  const invoice = [{ id: "total", label: "Total", value: "100", spans: [{ start: 0, end: 3 }] }]
  const { rerender } = render(<SourceMap sourceText="100 invoice A" fields={invoice} onCorrectField={onCorrectField} />)
  await user.click(screen.getByRole("button", { name: "Edit Total" }))
  await user.clear(screen.getByRole("textbox", { name: "Correct Total" }))
  await user.type(screen.getByRole("textbox", { name: "Correct Total" }), "999")
  rerender(<SourceMap sourceText="" fields={[]} onCorrectField={onCorrectField} />)
  rerender(<SourceMap sourceText="200 invoice B" fields={[{ ...invoice[0]!, value: "200" }]} onCorrectField={onCorrectField} />)
  expect(screen.queryByRole("textbox", { name: "Correct Total" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Edit Total" }))
  expect(screen.getByRole("textbox", { name: "Correct Total" })).toHaveValue("200")
  rerender(<SourceMap sourceText="200 invoice B" fields={[{ ...invoice[0]!, value: "200" }]} />)
  expect(screen.queryByRole("textbox", { name: "Correct Total" })).toBeNull()
  expect(onCorrectField).not.toHaveBeenCalled()
})

it("uses documentKey to distinguish identical text while preserving a draft within one document", async () => {
  const user = userEvent.setup()
  const onCorrectField = vi.fn()
  const field = { id: "total", label: "Total", value: "100", spans: [{ start: 0, end: 3 }] }
  const { rerender } = render(<SourceMap documentKey="A" sourceText="100" fields={[field]} onCorrectField={onCorrectField} />)
  await user.click(screen.getByRole("button", { name: "Edit Total" }))
  await user.clear(screen.getByRole("textbox", { name: "Correct Total" }))
  await user.type(screen.getByRole("textbox", { name: "Correct Total" }), "123")
  rerender(<SourceMap documentKey="A" sourceText="100 more" fields={[{ ...field }]} onCorrectField={onCorrectField} />)
  expect(screen.getByRole("textbox", { name: "Correct Total" })).toHaveValue("123")
  rerender(<SourceMap documentKey="B" sourceText="100 more" fields={[{ ...field }]} onCorrectField={onCorrectField} />)
  expect(screen.queryByRole("textbox", { name: "Correct Total" })).toBeNull()
  expect(onCorrectField).not.toHaveBeenCalled()
})

it("keeps the focused later source span visible when keyboard activation selects its field", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  render(<SourceMap sourceText="First ... Last" fields={[{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }]} />)
  const pane = screen.getByRole("region", { name: "Source document" })
  const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
  pane.getBoundingClientRect = () => rect(0, 100)
  marks[0]!.getBoundingClientRect = () => rect(-200, -180)
  marks[1]!.getBoundingClientRect = () => rect(30, 50)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => marks[1]!.focus())
  fireEvent.keyDown(marks[1]!, { key: "Enter" })
  expect(marks[1]).toHaveFocus()
  expect(scroll).not.toHaveBeenCalled()
})

it("keeps the active source span in place when later streamed fields appear", () => {
  vi.useFakeTimers()
  try {
    const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
    const incoming = [{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }, { id: "next", label: "Next", value: "x" }]
    render(<SourceMap sourceText="First ... Last" fields={incoming} streaming />)
    act(() => { vi.advanceTimersByTime(280) })
    const pane = screen.getByRole("region", { name: "Source document" })
    const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
    pane.getBoundingClientRect = () => rect(0, 100)
    marks[0]!.getBoundingClientRect = () => rect(-200, -180)
    marks[1]!.getBoundingClientRect = () => rect(30, 50)
    const scroll = vi.fn(); pane.scrollTo = scroll
    act(() => marks[1]!.focus())
    fireEvent.keyDown(marks[1]!, { key: "Enter" })
    act(() => { vi.advanceTimersByTime(280) })
    expect(screen.getByRole("button", { name: /^Next/ })).toBeVisible()
    expect(scroll).not.toHaveBeenCalled()
  } finally { vi.useRealTimers() }
})

it("retains keyboard focus when a newly revealed overlapping span splits the focused mark", () => {
  vi.useFakeTimers()
  try {
    const incoming = [
      { id: "whole", label: "Whole", value: "abcdefghij", spans: [{ start: 0, end: 10 }] },
      { id: "inside", label: "Inside", value: "fgh", spans: [{ start: 5, end: 8 }] },
    ]
    render(<SourceMap sourceText="abcdefghij" fields={incoming} streaming />)
    act(() => { vi.advanceTimersByTime(280) })
    const sourcePane = screen.getByRole("region", { name: "Source document" })
    const original = within(sourcePane).getByRole("button", { name: /Source span for Whole/ })
    act(() => original.focus())
    fireEvent.keyDown(original, { key: "Enter" })
    act(() => { vi.advanceTimersByTime(280) })
    expect(sourcePane.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).toHaveAttribute("role", "button")
    expect(within(sourcePane).getByRole("button", { name: "Source span for Whole: abcde" })).toHaveFocus()
  } finally { vi.useRealTimers() }
})

it("does not reclaim focus after the user leaves a source span before it splits", () => {
  vi.useFakeTimers()
  try {
    const incoming = [
      { id: "whole", label: "Whole", value: "abcdefghij", spans: [{ start: 0, end: 10 }] },
      { id: "inside", label: "Inside", value: "fgh", spans: [{ start: 5, end: 8 }] },
    ]
    render(<><button>Outside</button><SourceMap sourceText="abcdefghij" fields={incoming} streaming /></>)
    act(() => { vi.advanceTimersByTime(280) })
    act(() => screen.getByRole("button", { name: /Source span for Whole/ }).focus())
    const outside = screen.getByRole("button", { name: "Outside" })
    act(() => outside.focus())
    act(() => { vi.advanceTimersByTime(280) })
    expect(outside).toHaveFocus()
  } finally { vi.useRealTimers() }
})

it("locates a later controlled selection after a rejected source request and focus has left", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "a", label: "A", value: "First", spans: [{ start: 0, end: 5 }] }, { id: "b", label: "B", value: "Last", spans: [{ start: 10, end: 14 }] }]
  const view = (id: string) => <><button>Outside</button><SourceMap sourceText="First ... Last" fields={rows} selectedFieldId={id} /></>
  const { rerender } = render(view("a"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const target = within(pane).getByRole("button", { name: /Source span for B/ })
  pane.getBoundingClientRect = () => rect(0, 100)
  target.getBoundingClientRect = () => rect(150, 170)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => target.focus())
  fireEvent.keyDown(target, { key: "Enter" }) // The controlled host leaves A selected.
  act(() => screen.getByRole("button", { name: "Outside" }).focus())
  rerender(view("b")) // A later independent host selection must locate B.
  expect(scroll).toHaveBeenCalledOnce()
})

it("keeps the focused source position when a controlled host accepts the request later", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "a", label: "A", value: "First", spans: [{ start: 0, end: 5 }] }, { id: "b", label: "B", value: "Last", spans: [{ start: 10, end: 14 }] }]
  const view = (id: string) => <SourceMap sourceText="First ... Last" fields={rows} selectedFieldId={id} />
  const { rerender } = render(view("a"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const target = within(pane).getByRole("button", { name: /Source span for B/ })
  pane.getBoundingClientRect = () => rect(0, 100); target.getBoundingClientRect = () => rect(150, 170)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => target.focus()); fireEvent.keyDown(target, { key: "Enter" })
  rerender(view("b"))
  expect(target).toHaveFocus()
  expect(scroll).not.toHaveBeenCalled()
})

it("does not move the source pane for an immediately accepted touch that does not focus the mark", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "a", label: "A", value: "First", spans: [{ start: 0, end: 5 }] }, { id: "b", label: "B", value: "Last", spans: [{ start: 10, end: 14 }] }]
  function Host() {
    const [selected, setSelected] = useState<string | null>("a")
    return <><button>Outside</button><SourceMap sourceText="First ... Last" fields={rows} selectedFieldId={selected} onSelectedFieldChange={setSelected} /></>
  }
  render(<Host />)
  const pane = screen.getByRole("region", { name: "Source document" })
  const target = within(pane).getByRole("button", { name: /Source span for B/ })
  pane.getBoundingClientRect = () => rect(0, 100); target.getBoundingClientRect = () => rect(150, 170)
  const scroll = vi.fn(); pane.scrollTo = scroll
  const outside = screen.getByRole("button", { name: "Outside" })
  act(() => outside.focus())
  fireEvent.pointerDown(target, { pointerType: "touch", button: 0 })
  fireEvent.click(target, { detail: 1 })
  expect(fieldOption(/^B/)).toHaveAttribute("aria-pressed", "true")
  expect(outside).toHaveFocus()
  expect(scroll).not.toHaveBeenCalled()
})

it.each(["source pane", "another mark"])("keeps %s focused when touch selects another source mark", (origin) => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "a", label: "A", value: "First", spans: [{ start: 0, end: 5 }] }, { id: "b", label: "B", value: "Last", spans: [{ start: 10, end: 14 }] }]
  function Host() {
    const [selected, setSelected] = useState<string | null>("a")
    return <SourceMap sourceText="First ... Last" fields={rows} selectedFieldId={selected} onSelectedFieldChange={setSelected} />
  }
  render(<Host />)
  const pane = screen.getByRole("region", { name: "Source document" })
  const first = within(pane).getByRole("button", { name: /Source span for A/ })
  const target = within(pane).getByRole("button", { name: /Source span for B/ })
  pane.getBoundingClientRect = () => rect(0, 100); target.getBoundingClientRect = () => rect(150, 170)
  const scroll = vi.fn(); pane.scrollTo = scroll
  const focused = origin === "source pane" ? pane : first
  act(() => focused.focus())
  fireEvent.pointerDown(target, { pointerType: "touch", button: 0 }); fireEvent.click(target, { detail: 1 })
  expect(fieldOption(/^B/)).toHaveAttribute("aria-pressed", "true")
  expect(focused).toHaveFocus()
  expect(scroll).not.toHaveBeenCalled()
})

it("does not retain a rejected non-focusing touch as the origin of a later controlled update", async () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "a", label: "A", value: "First", spans: [{ start: 0, end: 5 }] }, { id: "b", label: "B", value: "Last", spans: [{ start: 10, end: 14 }] }]
  const view = (id: string) => <><button>Outside</button><SourceMap sourceText="First ... Last" fields={rows} selectedFieldId={id} /></>
  const { rerender } = render(view("a"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const target = within(pane).getByRole("button", { name: /Source span for B/ })
  pane.getBoundingClientRect = () => rect(0, 100); target.getBoundingClientRect = () => rect(150, 170)
  const scroll = vi.fn(); pane.scrollTo = scroll
  const outside = screen.getByRole("button", { name: "Outside" })
  act(() => outside.focus())
  fireEvent.pointerDown(target, { pointerType: "touch", button: 0 }); fireEvent.click(target, { detail: 1 })
  await act(async () => {}) // The host rejected the request and a later turn begins.
  rerender(view("b"))
  expect(outside).toHaveFocus()
  expect(scroll).toHaveBeenCalledOnce()
})

it("locates a controlled selection across document A to B to A", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }]
  const view = (key: string) => <SourceMap documentKey={key} sourceText="First ... Last" fields={rows} selectedFieldId="both" />
  const { rerender } = render(view("A"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
  pane.getBoundingClientRect = () => rect(0, 100); marks[0]!.getBoundingClientRect = () => rect(-200, -180)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => marks[1]!.focus()); fireEvent.keyDown(marks[1]!, { key: "Enter" })
  rerender(view("B")); expect(scroll).toHaveBeenCalledTimes(1)
  rerender(view("A")); expect(scroll).toHaveBeenCalledTimes(2)
})

it("uses source text as document identity when no document key is supplied", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }]
  const view = (text: string) => <SourceMap sourceText={text} fields={rows} selectedFieldId="both" />
  const { rerender } = render(view("First ... Last"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
  pane.getBoundingClientRect = () => rect(0, 100); marks[0]!.getBoundingClientRect = () => rect(-200, -180)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => marks[1]!.focus()); fireEvent.keyDown(marks[1]!, { key: "Enter" })
  rerender(view("Other ... Last"))
  expect(scroll).toHaveBeenCalledOnce()
})

it("keeps the source reading position when keyed document text grows", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }]
  const view = (text: string) => <SourceMap documentKey="stable" sourceText={text} fields={rows} selectedFieldId="both" />
  const { rerender } = render(view("First ... Last"))
  const pane = screen.getByRole("region", { name: "Source document" })
  const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
  pane.getBoundingClientRect = () => rect(0, 100); marks[0]!.getBoundingClientRect = () => rect(-200, -180)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => marks[1]!.focus()); fireEvent.keyDown(marks[1]!, { key: "Enter" })
  rerender(view("First ... Last and more"))
  expect(marks[1]).toHaveFocus()
  expect(scroll).not.toHaveBeenCalled()
})

it.each(["document", "value", "permission", "removed"])("restores edit focus safely when the host changes %s", (change) => {
  const correct = vi.fn()
  const initial = [{ id: "total", label: "Total", value: "100", spans: [{ start: 0, end: 3 }] }]
  const view = (next = false) => <SourceMap documentKey={next && change === "document" ? "B" : "A"} sourceText="100" fields={next && change === "removed" ? [] : next && change === "value" ? [{ ...initial[0]!, value: "200" }] : initial} onCorrectField={next && change === "permission" ? undefined : correct} />
  const { rerender } = render(view())
  fireEvent.click(screen.getByRole("button", { name: "Edit Total" }))
  expect(screen.getByRole("textbox", { name: "Correct Total" })).toHaveFocus()
  rerender(view(true))
  expect(screen.queryByRole("textbox", { name: "Correct Total" })).toBeNull()
  expect(change === "removed" ? screen.getByRole("region", { name: "Source map" }) : fieldOption(/^Total/)).toHaveFocus()
})

it.each(["Save", "Cancel"])("returns focus when the host revokes editing while %s is focused", (action) => {
  const rows = [{ id: "total", label: "Total", value: "100" }]
  const { rerender } = render(<SourceMap sourceText="100" fields={rows} onCorrectField={vi.fn()} />)
  fireEvent.click(fieldOption("Edit Total"))
  act(() => fieldOption(action).focus())

  rerender(<SourceMap sourceText="100" fields={rows} />)

  expect(screen.queryByRole("button", { name: action })).toBeNull()
  expect(fieldOption(/^Total/)).toHaveFocus()
})

it.each(["field", "field action", "source mark", "source pane"] as const)("returns focus when loading removes the focused %s", (target) => {
  const props = { sourceText: source, fields, onVerify: vi.fn() }
  const { rerender } = render(<SourceMap {...props} />)
  const pane = screen.getByRole("region", { name: "Source document" })
  const targets = {
    field: fieldOption(/^Vendor/),
    "field action": fieldOption("Verify Vendor"),
    "source mark": within(pane).getAllByRole("button", { name: /Source span for Vendor/ })[0]!,
    "source pane": pane,
  }
  act(() => targets[target].focus())

  rerender(<SourceMap {...props} loading />)

  expect(screen.getByRole("region", { name: "Source map" })).toHaveFocus()
})

it("does not reclaim edit focus after the user has left before the host removes the field", () => {
  const correct = vi.fn()
  const rows = [{ id: "total", label: "Total", value: "100", spans: [{ start: 0, end: 3 }] }]
  const view = (fields: SourceMapField[]) => <><button>Outside</button><SourceMap sourceText="100" fields={fields} onCorrectField={correct} /></>
  const { rerender } = render(view(rows))
  fireEvent.click(screen.getByRole("button", { name: "Edit Total" }))
  const outside = screen.getByRole("button", { name: "Outside" })
  act(() => outside.focus())
  rerender(view([]))
  expect(outside).toHaveFocus()
})

it.each(["Retry", "Cancel"])("returns focus when async %s removes the focused action", (action) => {
  vi.useFakeTimers()
  try {
    function Host() {
      const [pending, setPending] = useState(true)
      const finish = () => window.setTimeout(() => setPending(false), 10)
      return <SourceMap sourceText="Hello" fields={[]} error={action === "Retry" && pending ? "Error" : undefined} onRetry={finish} streaming={action === "Cancel" && pending} onCancel={finish} />
    }
    render(<Host />)
    const button = screen.getByRole("button", { name: action })
    act(() => button.focus()); fireEvent.click(button)
    act(() => { vi.advanceTimersByTime(10) })
    expect(screen.queryByRole("button", { name: action })).toBeNull()
    expect(screen.getByRole("region", { name: "Source map" })).toHaveFocus()
  } finally { vi.useRealTimers() }
})

it.each(["Retry", "Cancel"])("does not reclaim focus if the user leaves during async %s", (action) => {
  vi.useFakeTimers()
  try {
    function Host() {
      const [pending, setPending] = useState(true)
      const finish = () => window.setTimeout(() => setPending(false), 10)
      return <><button>Outside</button><SourceMap sourceText="Hello" fields={[]} error={action === "Retry" && pending ? "Error" : undefined} onRetry={finish} streaming={action === "Cancel" && pending} onCancel={finish} /></>
    }
    render(<Host />)
    const button = screen.getByRole("button", { name: action })
    act(() => button.focus()); fireEvent.click(button)
    const outside = screen.getByRole("button", { name: "Outside" })
    act(() => outside.focus())
    act(() => { vi.advanceTimersByTime(10) })
    expect(outside).toHaveFocus()
  } finally { vi.useRealTimers() }
})

it("relocates the first source span when the selected field is activated again from the field list", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON() {} })
  const rows = [{ id: "both", label: "Both", value: "x", spans: [{ start: 0, end: 5 }, { start: 10, end: 14 }] }]
  render(<SourceMap sourceText="First ... Last" fields={rows} selectedFieldId="both" />)
  const pane = screen.getByRole("region", { name: "Source document" })
  const marks = within(pane).getAllByRole("button", { name: /Source span for Both/ })
  pane.getBoundingClientRect = () => rect(0, 100); marks[0]!.getBoundingClientRect = () => rect(-200, -180)
  const scroll = vi.fn(); pane.scrollTo = scroll
  act(() => marks[1]!.focus()); fireEvent.keyDown(marks[1]!, { key: "Enter" })
  act(() => fieldOption(/^Both/).focus())
  expect(scroll).toHaveBeenCalledOnce()
})

it.each([
  ["onVerify", "Verify"],
  ["onFlag", "Flag"],
  ["onCorrectField", "Edit"],
  ["onRevertField", "Revert"],
] as const)("returns focus to the field when the host withdraws %s", (callback, action) => {
  const corrected = fields.map((field) =>
    field.id === "total" ? { ...field, correctedValue: "¥120" } : field,
  )
  const view = (permitted: boolean) => (
    <SourceMap sourceText={source} fields={corrected} {...(permitted ? { [callback]: vi.fn() } : {})} />
  )
  const { rerender } = render(view(true))
  const button = screen.getByRole("button", { name: `${action} Total due` })
  act(() => button.focus())
  expect(button).toHaveFocus()

  rerender(view(false))

  expect(button).not.toBeInTheDocument()
  expect(fieldOption(/^Total due/)).toHaveFocus()
})

it("returns focus to the field when an external correction update removes Revert", () => {
  const corrected = fields.map((field) =>
    field.id === "total" ? { ...field, correctedValue: "¥120" } : field,
  )
  const onRevertField = vi.fn()
  const view = (rows: SourceMapField[]) =>
    <SourceMap sourceText={source} fields={rows} onRevertField={onRevertField} />
  const { rerender } = render(view(corrected))
  const revert = screen.getByRole("button", { name: "Revert Total due" })
  act(() => revert.focus())

  rerender(view(fields))

  expect(revert).not.toBeInTheDocument()
  expect(fieldOption(/^Total due/)).toHaveFocus()
  expect(onRevertField).not.toHaveBeenCalled()
})

it("focuses the editor directly and selects once on keyboard Edit", async () => {
  const user = userEvent.setup()
  const onSelectField = vi.fn()
  const onSelectedFieldChange = vi.fn()
  render(
    <SourceMap
      sourceText={source}
      fields={fields}
      onCorrectField={vi.fn()}
      onSelectField={onSelectField}
      onSelectedFieldChange={onSelectedFieldChange}
    />,
  )
  const edit = screen.getByRole("button", { name: "Edit Total due" })
  act(() => edit.focus())
  await user.keyboard("{Enter}")

  expect(screen.getByRole("textbox", { name: "Correct Total due" })).toHaveFocus()
  expect(onSelectField).toHaveBeenCalledExactlyOnceWith("total")
  expect(onSelectedFieldChange).toHaveBeenCalledExactlyOnceWith("total")
})
