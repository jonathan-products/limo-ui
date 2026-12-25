import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState, type FormEvent } from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { LimoLocaleProvider } from "../src/locale"
import sourceMapCss from "../src/ai/source-map.css?raw"
import { expect, it, vi } from "vitest"
import {
  SourceMap,
  flattenSourceText,
  normalizeSpans,
  sliceSource,
  type SourceMapField,
} from "../src/ai/SourceMap"

const source =
  "Vendor Northwind Traders. Invoice INV-2048. Total due $5,994.00. Terms Net 30. Remit to Northwind Traders."

const fields: SourceMapField[] = [
  {
    id: "vendor",
    label: "Vendor",
    value: "Northwind Traders",
    spans: [
      { start: source.indexOf("Northwind Traders"), end: source.indexOf("Northwind Traders") + 17 },
      {
        start: source.lastIndexOf("Northwind Traders"),
        end: source.lastIndexOf("Northwind Traders") + 17,
      },
    ],
    confidence: 0.98,
  },
  {
    id: "invoice",
    label: "Invoice #",
    value: "INV-2048",
    spans: [{ start: source.indexOf("INV-2048"), end: source.indexOf("INV-2048") + 8 }],
    confidence: 91,
  },
  {
    id: "total",
    label: "Total due",
    value: "$5,994.00",
    spans: [
      { start: source.indexOf("Total due"), end: source.indexOf("Total due") + 9 },
      { start: source.indexOf("$5,994.00"), end: source.indexOf("$5,994.00") + 9 },
    ],
  },
  {
    id: "po",
    label: "Purchase order",
    value: "PO-7781",
    provenance: "not_in_input",
  },
  {
    id: "owner",
    label: "Account owner",
    value: "Priya Shah",
    provenance: "lookup",
    lookupSource: "Looked up in CRM",
  },
]

function fieldOption(name: string | RegExp) {
  return screen.getByRole("button", { name })
}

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

it("flattens structured source segments and slices overlapping spans", () => {
  expect(flattenSourceText(["Hello ", { text: "world" }])).toBe("Hello world")
  const spans = normalizeSpans(
    [
      { id: "a", label: "A", value: "Hello", spans: [{ start: 0, end: 5 }] },
      { id: "b", label: "B", value: "lo wo", spans: [{ start: 3, end: 8 }] },
      {
        id: "bad",
        label: "Bad",
        value: "x",
        spans: [
          { start: 9, end: 2 },
          { start: -4, end: 1 },
        ],
      },
    ],
    11,
  )
  expect(spans.map(({ fieldId, start, end }) => [fieldId, start, end])).toEqual([
    ["a", 0, 5],
    ["b", 3, 8],
  ])
  const slices = sliceSource("Hello world", spans)
  expect(slices.some((slice) => slice.fieldIds.includes("a") && slice.fieldIds.includes("b"))).toBe(true)
})

it("keeps missing and lookup values out of source highlights even if stale spans are supplied", async () => {
  const user = userEvent.setup()
  const span = { start: 0, end: 4 }
  const fields: SourceMapField[] = [
    { id: "source", label: "Matched", value: "Text", spans: [span] },
    { id: "missing", label: "Missing", value: "Text", spans: [span], provenance: "not_in_input" },
    { id: "lookup", label: "Lookup", value: "Text", spans: [span], lookupSource: "From CRM" },
  ]
  render(<SourceMap sourceText="Text" fields={fields} />)
  const sourcePane = screen.getByRole("region", { name: "Source document" })
  const mark = within(sourcePane).getByRole("button", { name: "Source span for Matched: Text" })
  await user.click(mark)
  expect(fieldOption(/^Matched/)).toHaveAttribute("aria-pressed", "true")
  await user.click(fieldOption(/^Missing/))
  expect(screen.getByText("Not in input")).toBeInTheDocument()
  expect(mark).not.toHaveAttribute("data-selected")
  await user.click(fieldOption(/^Lookup/))
  expect(screen.getByText("From CRM")).toBeInTheDocument()
  expect(mark).not.toHaveAttribute("data-selected")
  expect(within(sourcePane).queryByRole("status")).toBeNull()
})

it("marks explicitly source-backed fields missing when no usable range links them", async () => {
  const user = userEvent.setup()
  const displayFields: SourceMapField[] = [
    { id: "empty", label: "Empty range", value: "Invoice", provenance: "source", spans: [] },
    { id: "outside", label: "Outside range", value: "Invoice", provenance: "source", spans: [{ start: 12, end: 18 }] },
    { id: "unbounded", label: "Unbounded range", value: "Invoice", provenance: "source", spans: [{ start: -Infinity, end: Infinity }] },
    { id: "actually-linked", label: "Linked", value: "Invoice", provenance: "source", spans: [{ start: 0, end: 7 }] },
    { id: "overlap", label: "Overlap", value: "In", spans: [{ start: 0, end: 2 }] },
    { id: "lookup", label: "Exhibit", value: "Missing", provenance: "lookup" },
  ]
  render(<SourceMap fields={displayFields} sourceText="Invoice" />)
  const linked = fieldOption(/^Linked/)
  await user.click(linked)
  const sourcePane = screen.getByRole("region", { name: "Source document" })
  const selected = () => within(sourcePane).getAllByRole("button").filter((mark) =>
    mark.getAttribute("data-selected") === "true",
  )
  expect(selected().map((mark) => mark.textContent).join("")).toBe("Invoice")
  expect(selected()[0]).toHaveAccessibleName("Source span for Linked, Overlap: In")

  for (const name of [/^Empty range/, /^Outside range/, /^Unbounded range/]) {
    const field = fieldOption(name)
    await user.click(field)
    expect(within(field).getByText("Not in input")).toBeVisible()
    expect(within(sourcePane).getByRole("status")).toHaveTextContent("has no source span")
    expect(selected()).toHaveLength(0)
  }
  await user.click(fieldOption(/^Exhibit/))
  expect(screen.getByText("Looked up")).toBeVisible()
  expect(within(sourcePane).queryByRole("status")).toBeNull()
})

it("keeps complete UTF-16 characters intact when a field range splits a surrogate pair", () => {
  const rows: SourceMapField[] = [
    { id: "partial-end", label: "Partial end", value: "Unverified", spans: [{ start: 0, end: 1 }] },
    { id: "partial-start", label: "Partial start", value: "Unverified", spans: [{ start: 1, end: 9 }] },
    { id: "receipt", label: "Receipt", value: "🧾", spans: [{ start: 0, end: 2 }] },
    { id: "total", label: "Total", value: "120", spans: [{ start: 3, end: 6 }] },
  ]
  render(<SourceMap sourceText="🧾 120 USD" fields={rows} />)

  expect(screen.getAllByText("Not in input")).toHaveLength(2)
  const source = screen.getByRole("region", { name: "Source document" })
  expect(within(source).getByRole("button", { name: "Source span for Receipt: 🧾" })).toHaveTextContent("🧾")
  expect(within(source).getByRole("button", { name: "Source span for Total: 120" })).toHaveTextContent("120")
})

it("uses half-open UTF-16 ranges into the exact joined source and preserves an edit through locale changes", async () => {
  const user = userEvent.setup()
  const sourceText = [{ text: "🧾账单：" }, "¥120"]
  const spanFields: SourceMapField[] = [
    { id: "total", label: "应付金额", value: "¥120", spans: [{ start: 5, end: 9 }] },
    { id: "code-point-offset", label: "错误偏移", value: "¥120", spans: [{ start: 4, end: 8 }] },
  ]
  const onCorrectField = vi.fn()
  const subject = <SourceMap fields={spanFields} sourceText={sourceText} onCorrectField={onCorrectField} />
  const { rerender } = render(<LimoLocaleProvider locale="en">{subject}</LimoLocaleProvider>)

  await user.click(fieldOption(/^错误偏移/))
  const sourcePane = screen.getByRole("region", { name: "Source document" })
  const selectedText = () =>
    within(sourcePane).getAllByRole("button")
      .filter((mark) => mark.getAttribute("data-selected") === "true")
      .map((mark) => mark.textContent)
      .join("")
  expect(selectedText()).toBe("：¥12")
  await user.click(screen.getByRole("button", { name: "Source span for 应付金额: 0" }))
  expect(fieldOption(/^应付金额/)).toHaveAttribute("aria-pressed", "true")
  expect(sourcePane.textContent).toBe("🧾账单：¥120")
  expect(selectedText()).toBe("¥120")

  const field = fieldOption(/^应付金额/).parentElement!
  await user.click(within(field).getByRole("button", { name: "Edit 应付金额" }))
  const input = screen.getByRole("textbox", { name: "Correct 应付金额" })
  await user.clear(input)
  await user.type(input, "¥123 内部复核")
  rerender(<LimoLocaleProvider locale="zh-CN">{subject}</LimoLocaleProvider>)

  expect(screen.getByRole("region", { name: "来源文档" })).toHaveTextContent("🧾账单：¥120")
  const localizedFields = screen.getByRole("group", { name: "提取字段" })
  expect(within(localizedFields).getByRole("button", { name: /^应付金额/ })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("button", { name: "应付金额的来源片段：0" })).toHaveAttribute("data-selected", "true")
  const localizedInput = screen.getByRole("textbox", { name: "修正应付金额" })
  expect(localizedInput).toHaveValue("¥123 内部复核")
  expect(onCorrectField).not.toHaveBeenCalled()
  await user.type(localizedInput, "{enter}")
  expect(onCorrectField).toHaveBeenCalledExactlyOnceWith("total", "¥123 内部复核")
})

it("selects a field and highlights every linked source span", async () => {
  const user = userEvent.setup()
  const onSelectField = vi.fn()
  const onSelectedFieldChange = vi.fn()
  render(
    <SourceMap
      sourceText={source}
      fields={fields}
      onSelectField={onSelectField}
      onSelectedFieldChange={onSelectedFieldChange}
    />,
  )

  await user.click(fieldOption(/^Vendor/))
  expect(onSelectField).toHaveBeenCalledWith("vendor")
  expect(onSelectedFieldChange).toHaveBeenCalledWith("vendor")
  expect(fieldOption(/^Vendor/)).toHaveAttribute("aria-pressed", "true")
  expect(fieldOption(/^Vendor/)).toHaveAttribute("aria-current", "true")

  const vendorSpans = screen.getAllByRole("button", { name: /Source span for Vendor/ })
  expect(vendorSpans).toHaveLength(2)
  for (const span of vendorSpans) expect(span).toHaveAttribute("data-selected", "true")
  expect(screen.getByText("0 of 5 verified")).toBeVisible()
})

it("notifies a controlled host once per click, even when the click moves focus", async () => {
  const user = userEvent.setup()
  const onSelectField = vi.fn()
  const onSelectedFieldChange = vi.fn()
  render(
    <SourceMap
      sourceText={source}
      fields={fields}
      selectedFieldId="total"
      onSelectField={onSelectField}
      onSelectedFieldChange={onSelectedFieldChange}
    />,
  )

  const vendor = fieldOption(/^Vendor/)
  await user.click(vendor)
  expect(vendor).toHaveFocus()
  expect(vendor).toHaveAttribute("aria-pressed", "false")
  expect(fieldOption(/^Total due/)).toHaveAttribute("aria-pressed", "true")
  expect(onSelectField.mock.calls).toEqual([["vendor"]])
  expect(onSelectedFieldChange.mock.calls).toEqual([["vendor"]])

  await user.click(vendor)
  await user.keyboard("{Enter}")
  const invoice = fieldOption(/^Invoice #/)
  // Some platforms activate a button with a tap without moving focus.
  fireEvent.pointerDown(invoice, { pointerType: "touch", button: 0 })
  fireEvent.click(invoice, { detail: 1 })
  expect(vendor).toHaveFocus()
  expect(onSelectField.mock.calls).toEqual([["vendor"], ["vendor"], ["vendor"], ["invoice"]])
  expect(onSelectedFieldChange.mock.calls).toEqual(onSelectField.mock.calls)
})

it("selects the matching field when a highlighted source span is activated", async () => {
  const user = userEvent.setup()
  render(<SourceMap sourceText={source} fields={fields} defaultSelectedFieldId="vendor" />)

  const invoiceSpan = screen.getByRole("button", { name: /Source span for Invoice #/ })
  await user.click(invoiceSpan)
  expect(fieldOption(/^Invoice #/)).toHaveAttribute("aria-pressed", "true")
  expect(invoiceSpan).toHaveAttribute("aria-pressed", "true")

  invoiceSpan.focus()
  await user.keyboard("{Enter}")
  expect(fieldOption(/^Invoice #/)).toHaveAttribute("aria-current", "true")
})

it("marks unmapped fields and lookup provenance", async () => {
  const user = userEvent.setup()
  render(<SourceMap sourceText={source} fields={fields} />)

  expect(screen.getByText("Not in input")).toBeVisible()
  expect(screen.getByText("No source span found")).toBeVisible()
  expect(screen.getByText("Looked up in CRM")).toBeVisible()
  expect(screen.getByText("98%")).toBeVisible()
  expect(screen.getByText("91%")).toBeVisible()

  await user.click(fieldOption(/^Purchase order/))
  expect(screen.getByText(/Purchase order has no source span/)).toBeVisible()
})

it("verifies and flags a field through host callbacks", async () => {
  const user = userEvent.setup()
  const onVerify = vi.fn()
  const onFlag = vi.fn()
  const { rerender } = render(
    <SourceMap sourceText={source} fields={fields} onVerify={onVerify} onFlag={onFlag} />,
  )

  const vendor = fieldOption(/^Vendor/).closest(".limo-source-map-field") as HTMLElement
  await user.click(within(vendor).getByRole("button", { name: "Verify Vendor" }))
  expect(onVerify).toHaveBeenCalledWith("vendor")

  rerender(
    <SourceMap
      sourceText={source}
      fields={fields.map((field) =>
        field.id === "vendor" ? { ...field, reviewStatus: "verified" } : field,
      )}
      onVerify={onVerify}
      onFlag={onFlag}
    />,
  )
  expect(screen.getByText("1 of 5 verified")).toBeVisible()
  expect(within(vendor).getByText("Verified")).toBeVisible()

  const invoice = fieldOption(/^Invoice #/).closest(".limo-source-map-field") as HTMLElement
  await user.click(within(invoice).getByRole("button", { name: "Flag Invoice #" }))
  expect(onFlag).toHaveBeenCalledWith("invoice")
})

it("records a correction, restores it on revert, and cancels an edit with Escape", async () => {
  const user = userEvent.setup()
  const onCorrectField = vi.fn()
  const onRevertField = vi.fn()
  const { rerender } = render(
    <SourceMap
      sourceText={source}
      fields={fields}
      onCorrectField={onCorrectField}
      onRevertField={onRevertField}
    />,
  )

  const total = fieldOption(/^Total due/).closest(".limo-source-map-field") as HTMLElement
  await user.click(within(total).getByRole("button", { name: "Edit Total due" }))
  const input = screen.getByRole("textbox", { name: "Correct Total due" })
  await user.clear(input)
  await user.type(input, "$5,990.00")
  await user.keyboard("{Enter}")
  expect(onCorrectField).toHaveBeenCalledWith("total", "$5,990.00")

  rerender(
    <SourceMap
      sourceText={source}
      fields={fields.map((field) =>
        field.id === "total" ? { ...field, correctedValue: "$5,990.00" } : field,
      )}
      onCorrectField={onCorrectField}
      onRevertField={onRevertField}
    />,
  )
  expect(within(total).getByText("$5,994.00")).toBeVisible()
  expect(within(total).getByText("$5,990.00")).toBeVisible()
  await user.click(within(total).getByRole("button", { name: "Revert Total due" }))
  expect(onRevertField).toHaveBeenCalledWith("total")

  await user.click(within(total).getByRole("button", { name: "Edit Total due" }))
  await user.keyboard("{Escape}")
  expect(screen.queryByRole("textbox", { name: "Correct Total due" })).toBeNull()
  expect(fieldOption(/^Total due/)).toHaveFocus()
})

it("keeps correction submission inside a host form", async () => {
  const user = userEvent.setup()
  const onCorrectField = vi.fn()
  const onHostSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault())
  render(
    <form aria-label="Invoice review" onSubmit={onHostSubmit}>
      <SourceMap sourceText={source} fields={fields} onCorrectField={onCorrectField} />
      <button type="submit">Submit review</button>
    </form>,
  )

  const total = fieldOption(/^Total due/)
  const row = total.closest(".limo-source-map-field") as HTMLElement
  await user.click(within(row).getByRole("button", { name: "Edit Total due" }))
  const input = screen.getByRole("textbox", { name: "Correct Total due" })
  await user.clear(input)
  await user.type(input, "¥120")
  await user.keyboard("{Enter}")
  expect(onCorrectField).toHaveBeenCalledExactlyOnceWith("total", "¥120")
  expect(onHostSubmit).not.toHaveBeenCalled()
  expect(total).toHaveFocus()

  await user.click(within(row).getByRole("button", { name: "Edit Total due" }))
  await user.click(within(row).getByRole("button", { name: "Save" }))
  expect(onCorrectField).toHaveBeenCalledTimes(2)
  expect(onHostSubmit).not.toHaveBeenCalled()
  await user.click(screen.getByRole("button", { name: "Submit review" }))
  expect(onHostSubmit).toHaveBeenCalledOnce()
})

it("leaves Enter and Escape to the input method during composition", async () => {
  const user = userEvent.setup()
  const onCorrectField = vi.fn()
  render(<SourceMap sourceText={source} fields={fields} onCorrectField={onCorrectField} />)
  const row = fieldOption(/^Total due/).closest(".limo-source-map-field") as HTMLElement
  await user.click(within(row).getByRole("button", { name: "Edit Total due" }))
  const input = screen.getByRole("textbox", { name: "Correct Total due" })
  await user.clear(input)
  await user.type(input, "¥120")
  fireEvent.keyDown(input, { key: "Enter", isComposing: true })
  fireEvent.keyDown(input, { key: "Escape", isComposing: true })
  expect(input).toHaveFocus()
  expect(input).toHaveValue("¥120")
  expect(onCorrectField).not.toHaveBeenCalled()
  await user.keyboard("{Escape}")
  expect(input).not.toBeInTheDocument()
  expect(fieldOption(/^Total due/)).toHaveFocus()
})

it("keeps focus on the field when Revert removes the focused action", async () => {
  const user = userEvent.setup()
  const onRevertField = vi.fn()
  const corrected = fields.map((field) =>
    field.id === "total" ? { ...field, correctedValue: "¥120" } : field,
  )
  const view = <SourceMap sourceText={source} fields={fields} onRevertField={onRevertField} />
  const { rerender } = render(<SourceMap sourceText={source} fields={corrected} onRevertField={onRevertField} />)
  const revert = screen.getByRole("button", { name: "Revert Total due" })
  act(() => revert.focus())
  await user.keyboard("{Enter}")
  expect(onRevertField).toHaveBeenCalledExactlyOnceWith("total")
  rerender(view)
  expect(revert).not.toBeInTheDocument()
  expect(fieldOption(/^Total due/)).toHaveFocus()
})

it("moves between fields with the keyboard", async () => {
  const user = userEvent.setup()
  const onSelectField = vi.fn()
  const onSelectedFieldChange = vi.fn()
  render(
    <SourceMap
      sourceText={source}
      fields={fields}
      onSelectField={onSelectField}
      onSelectedFieldChange={onSelectedFieldChange}
    />,
  )
  const vendor = fieldOption(/^Vendor/)
  act(() => vendor.focus())
  onSelectField.mockClear()
  onSelectedFieldChange.mockClear()
  await user.keyboard("{ArrowDown}")
  expect(fieldOption(/^Invoice #/)).toHaveFocus()
  expect(fieldOption(/^Invoice #/)).toHaveAttribute("aria-pressed", "true")
  await user.keyboard("{End}")
  expect(fieldOption(/^Account owner/)).toHaveFocus()
  await user.keyboard("{Home}")
  expect(fieldOption(/^Vendor/)).toHaveFocus()
  await user.keyboard("{ArrowUp}")
  expect(fieldOption(/^Vendor/)).toHaveFocus()
  expect(onSelectField.mock.calls).toEqual([["invoice"], ["owner"], ["vendor"]])
  expect(onSelectedFieldChange.mock.calls).toEqual([["invoice"], ["owner"], ["vendor"]])
})

it("shows loading, empty, error and retry states", async () => {
  const user = userEvent.setup()
  const onRetry = vi.fn()
  const { rerender } = render(<SourceMap sourceText={source} fields={fields} loading />)
  expect(screen.getByText("Loading source map…")).toBeVisible()
  expect(screen.queryByRole("group", { name: "Extracted fields" })).toBeNull()

  rerender(<SourceMap sourceText="" fields={[]} />)
  expect(screen.getByText("Nothing to review")).toBeVisible()
  expect(screen.getByText("No extracted fields yet.")).toBeVisible()

  rerender(
    <SourceMap sourceText={source} fields={fields} error="The extractor timed out." onRetry={onRetry} />,
  )
  expect(screen.getByRole("alert")).toHaveTextContent("The extractor timed out.")
  await user.click(screen.getByRole("button", { name: "Retry" }))
  expect(onRetry).toHaveBeenCalledOnce()
})

it("reveals streamed fields and supports cancel", async () => {
  const user = userEvent.setup()
  const onCancel = vi.fn()
  render(<SourceMap sourceText={source} fields={fields} streaming onCancel={onCancel} />)
  expect(screen.getByText("Extracting fields…")).toBeVisible()
  expect(screen.queryByRole("button", { name: /^Account owner/ })).toBeNull()
  expect(await screen.findByRole("button", { name: /^Vendor/ })).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Cancel" }))
  expect(onCancel).toHaveBeenCalledOnce()
})

it("restarts progressive reveal when an existing map starts another extraction", async () => {
  const view = <SourceMap sourceText={source} fields={fields} />
  const { rerender } = render(view)
  expect(fieldOption(/^Account owner/)).toBeVisible()

  const streamingView = <SourceMap sourceText={source} fields={fields} streaming />
  rerender(streamingView)
  expect(screen.queryByRole("button", { name: /^Vendor/ })).toBeNull()
  expect(await screen.findByRole("button", { name: /^Vendor/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: /^Account owner/ })).toBeNull()
  rerender(view)
  expect(fieldOption(/^Account owner/)).toBeVisible()
})

it("replays the reveal for a new document while streaming remains active", () => {
  vi.useFakeTimers()
  try {
    const view = (key: string, value: string) => (
      <SourceMap documentKey={key} sourceText={value} fields={[{ id: "vendor", label: "Vendor", value }]} streaming />
    )
    const { rerender } = render(view("A", "Alpha"))
    act(() => vi.advanceTimersByTime(280))
    expect(fieldOption(/^Vendor\s*Alpha/)).toBeVisible()

    rerender(view("B", "Beta"))
    expect(screen.queryByRole("button", { name: /^Vendor\s*Beta/ })).toBeNull()
    act(() => vi.advanceTimersByTime(280))
    expect(fieldOption(/^Vendor\s*Beta/)).toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})

it.each([undefined, "same-document"])("keeps already revealed fields as source text grows for key %s", (documentKey) => {
  vi.useFakeTimers()
  try {
    const first = { id: "vendor", label: "Vendor", value: "Alpha" }
    const second = { id: "invoice", label: "Invoice", value: "123" }
    const view = (text: string, rows: SourceMapField[]) => (
      <SourceMap documentKey={documentKey} sourceText={text} fields={rows} streaming />
    )
    const { rerender } = render(view("Alpha", [first]))
    act(() => vi.advanceTimersByTime(280))
    expect(fieldOption(/^Vendor/)).toBeVisible()

    rerender(view("Alpha 123", [first, second]))
    expect(fieldOption(/^Vendor/)).toBeVisible()
    expect(screen.queryByRole("button", { name: /^Invoice/ })).toBeNull()
    act(() => vi.advanceTimersByTime(280))
    expect(fieldOption(/^Invoice/)).toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})

it("hydrates streamed fields without dropping the server markup under reduced motion", async () => {
  const view = <SourceMap sourceText={source} fields={fields} streaming />
  const container = document.createElement("div")
  document.body.append(container)
  const onRecoverableError = vi.fn()
  const original = window.matchMedia
  let root: Root | undefined
  try {
    const matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    window.matchMedia = matchMedia
    container.innerHTML = renderToString(view)
    matchMedia.mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    await act(async () => {
      root = hydrateRoot(container, view, { onRecoverableError })
    })
    expect(fieldOption(/^Account owner/)).toBeVisible()
    expect(onRecoverableError).not.toHaveBeenCalled()
  } finally {
    await act(async () => root?.unmount())
    container.remove()
    window.matchMedia = original
  }
})

it("shows every streamed field immediately when reduced motion is preferred", () => {
  const original = window.matchMedia
  window.matchMedia = ((query: string) => ({
    media: query,
    matches: query.includes("prefers-reduced-motion"),
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => true,
  })) as typeof window.matchMedia

  render(<SourceMap sourceText={source} fields={fields} streaming />)
  expect(screen.getByRole("button", { name: /^Account owner/ })).toBeVisible()
  window.matchMedia = original
})

it("uses instant scrolling when reduced motion is preferred", async () => {
  const user = userEvent.setup()
  const original = window.matchMedia
  const scrollTo = vi.fn()
  HTMLElement.prototype.scrollTo = scrollTo
  window.matchMedia = ((query: string) => ({
    media: query,
    matches: query.includes("prefers-reduced-motion"),
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => true,
  })) as typeof window.matchMedia

  render(<SourceMap sourceText={source} fields={fields} />)
  await user.click(fieldOption(/^Invoice #/))
  expect(scrollTo).toHaveBeenCalled()
  expect(scrollTo.mock.calls.some((call) => call[0]?.behavior === "auto")).toBe(true)
  window.matchMedia = original
})

it("accepts structured source segments and cycles overlapping spans", async () => {
  const user = userEvent.setup()
  render(
    <SourceMap
      sourceText={[{ text: "Pay " }, "Northwind", { text: " today" }]}
      fields={[
        {
          id: "vendor",
          label: "Vendor",
          value: "Northwind",
          spans: [{ start: 4, end: 13 }],
        },
        {
          id: "payee",
          label: "Payee",
          value: "Northwind",
          spans: [{ start: 4, end: 13 }],
        },
      ]}
    />,
  )

  const overlap = screen.getByRole("button", { name: /Source span for Vendor, Payee/ })
  await user.click(overlap)
  expect(fieldOption(/^Vendor/)).toHaveAttribute("aria-pressed", "true")
  await user.click(overlap)
  expect(fieldOption(/^Payee/)).toHaveAttribute("aria-pressed", "true")
})

it("highlights a field on hover without requiring a click", async () => {
  const user = userEvent.setup()
  render(<SourceMap sourceText={source} fields={fields} />)
  await user.hover(fieldOption(/^Invoice #/))
  expect(screen.getByRole("button", { name: /Source span for Invoice #/ })).toHaveAttribute(
    "data-active",
    "true",
  )
})
