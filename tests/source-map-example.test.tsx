import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import SourceMapExample from "../site/examples/SourceMap"

afterEach(() => vi.useRealTimers())

it("keeps the source visible without an empty result during the first extraction interval", () => {
  vi.useFakeTimers()
  render(<SourceMapExample />)
  fireEvent.click(screen.getByRole("button", { name: "Replay extraction" }))
  expect(screen.getByText("Extracting fields…")).toBeVisible()
  expect(screen.getByText("Waiting for the next field…")).toBeVisible()
  expect(screen.getByRole("region", { name: "Source document" })).toHaveTextContent("Northwind Traders")
  expect(screen.queryByText("Nothing to review")).toBeNull()
  expect(screen.queryByRole("button", { name: /^Vendor/ })).toBeNull()
  act(() => vi.advanceTimersByTime(280))
  expect(screen.getByRole("button", { name: /^Vendor/ })).toBeVisible()
}, 20000)

it("keeps the Chinese source visible when extraction is cancelled before the first field", () => {
  vi.useFakeTimers()
  render(<LimoLocaleProvider locale="zh-CN"><SourceMapExample /></LimoLocaleProvider>)
  fireEvent.click(screen.getByRole("button", { name: "重播提取" }))
  expect(screen.getByText("正在等待下一个字段…")).toBeVisible()
  expect(screen.getByRole("region", { name: "来源文档" })).toHaveTextContent("Northwind Traders")
  fireEvent.click(screen.getByRole("button", { name: "取消" }))
  act(() => vi.advanceTimersByTime(3000))
  expect(screen.queryByText("正在等待下一个字段…")).toBeNull()
  expect(screen.getByText("暂无提取字段。")).toBeVisible()
  expect(screen.getByRole("region", { name: "来源文档" })).toHaveTextContent("Northwind Traders")
  expect(screen.queryByRole("button", { name: /^供应商/ })).toBeNull()
}, 20000)

it("keeps the received fields and stops receiving future fields when extraction is cancelled", () => {
  vi.useFakeTimers()
  render(<SourceMapExample />)
  const replay = screen.getByRole("button", { name: "Replay extraction" })
  fireEvent.click(replay)
  expect(screen.queryByRole("button", { name: /^Vendor/ })).toBeNull()
  act(() => vi.advanceTimersByTime(280))
  expect(screen.getByRole("button", { name: /^Vendor/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: /^Invoice #/ })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
  expect(replay).toHaveFocus()
  act(() => vi.advanceTimersByTime(3000))
  expect(screen.getByRole("button", { name: /^Vendor/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: /^Invoice #/ })).toBeNull()
  expect(screen.queryByRole("button", { name: /^Purchase order/ })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Show error" }))
  fireEvent.click(screen.getByRole("button", { name: "Retry" }))
  expect(screen.getByRole("button", { name: /^Vendor/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: /^Invoice #/ })).toBeNull()
  fireEvent.click(replay)
  expect(screen.queryByRole("button", { name: /^Vendor/ })).toBeNull()
  for (let index = 0; index < 5; index++) act(() => vi.advanceTimersByTime(280))
  expect(screen.getByRole("button", { name: /^Purchase order/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull()
}, 20000)

it.each([true, false])("handles focus at extraction completion when Cancel is focused: %s", (cancelFocused) => {
  vi.useFakeTimers()
  render(<SourceMapExample />)
  const replay = screen.getByRole("button", { name: "Replay extraction" })
  const showError = screen.getByRole("button", { name: "Show error" })
  fireEvent.click(replay)
  act(() => screen.getByRole("button", { name: "Cancel" }).focus())
  if (!cancelFocused) act(() => showError.focus())

  for (let index = 0; index < 5; index++) act(() => vi.advanceTimersByTime(280))

  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull()
  expect(cancelFocused ? replay : showError).toHaveFocus()
})

it("restores focus when switching to reduced motion finishes extraction", () => {
  vi.useFakeTimers()
  const original = window.matchMedia
  let reduced = false
  const media = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...original(query), matches: reduced && query === "(prefers-reduced-motion: reduce)",
  }))
  try {
    render(<SourceMapExample />)
    const replay = screen.getByRole("button", { name: "Replay extraction" })
    fireEvent.click(replay)
    act(() => screen.getByRole("button", { name: "Cancel" }).focus())

    reduced = true
    act(() => vi.advanceTimersByTime(280))

    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull()
    expect(replay).toHaveFocus()
  } finally {
    media.mockRestore()
  }
})

it("preserves saved corrections and review decisions when retrying an error", async () => {
  render(<SourceMapExample />)
  const vendor = screen.getByRole("button", { name: /^Vendor/ }).parentElement!
  fireEvent.click(within(vendor).getByRole("button", { name: "Edit Vendor" }))
  fireEvent.change(screen.getByRole("textbox", { name: "Correct Vendor" }), { target: { value: "Corrected vendor" } })
  fireEvent.click(screen.getByRole("button", { name: "Save" }))
  await act(async () => {})
  fireEvent.click(within(vendor).getByRole("button", { name: "Verify Vendor" }))
  expect(within(vendor).getByText("Corrected vendor")).toBeVisible()
  expect(within(vendor).getByText("Verified")).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "Show error" }))
  fireEvent.click(screen.getByRole("button", { name: "Retry" }))
  expect(within(vendor).getByText("Corrected vendor")).toBeVisible()
  expect(within(vendor).getByText("Verified")).toBeVisible()
}, 20000)

it("reveals the whole fixture immediately when reduced motion is requested", () => {
  const original = window.matchMedia
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...original(query), matches: query === "(prefers-reduced-motion: reduce)",
  }))
  render(<SourceMapExample />)
  fireEvent.click(screen.getByRole("button", { name: "Replay extraction" }))
  expect(screen.getByRole("button", { name: /^Purchase order/ })).toBeVisible()
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull()
}, 20000)

it("restarts the first field timer when replay is pressed again before a field arrives", () => {
  vi.useFakeTimers()
  render(<SourceMapExample />)
  const replay = screen.getByRole("button", { name: "Replay extraction" })
  fireEvent.click(replay)
  act(() => vi.advanceTimersByTime(150))
  fireEvent.click(replay)
  act(() => vi.advanceTimersByTime(130))
  expect(screen.queryByRole("button", { name: /^Vendor/ })).toBeNull()
  act(() => vi.advanceTimersByTime(150))
  expect(screen.getByRole("button", { name: /^Vendor/ })).toBeVisible()
}, 20000)
