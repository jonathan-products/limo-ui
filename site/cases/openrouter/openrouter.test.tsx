import { expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { LimoLocaleProvider } from "@limo-ui/react"
import { copy } from "./copy"
import { OpenRouterCase } from "./OpenRouterCase"
function app(locale: "en" | "zh-CN" = "en") {
  return (
    <LimoLocaleProvider locale={locale}>
      <OpenRouterCase locale={locale} />
    </LimoLocaleProvider>
  )
}
const b = (name: string | RegExp) => screen.getByRole("button", { name })
const click = (name: string | RegExp) => fireEvent.click(b(name))
it("publishes matching nonempty locale keys", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  for (const lang of Object.values(copy)) expect(Object.values(lang).every((x) => x.trim())).toBe(true)
})
it("retains token drafts and active filters across language changes", () => {
  const { rerender } = render(app())
  const field = screen.getByLabelText("Input tokens")
  fireEvent.change(field, { target: { value: "9800" } })
  click("Vision")
  click("Reasoning")
  expect(screen.getByText("No matching models")).toBeVisible()
  rerender(app("zh-CN"))
  expect(screen.getByLabelText("输入令牌数")).toHaveValue("9800")
  expect(screen.getByText("没有匹配的模型")).toBeVisible()
  click("清除筛选")
  expect(b("添加 Orbit R1")).toBeEnabled()
})
it("shows an ordered fallback and keeps its price through a locale switch", () => {
  vi.useFakeTimers()
  try {
    const { rerender } = render(app())
    click("Run simulation")
    expect(b("Stop")).toBeEnabled()
    rerender(app("zh-CN"))
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText("已通过备用模型完成")).toBeVisible()
    click("查看记录")
    expect(screen.getByLabelText("搜索请求")).toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})
it("disallows invalid request sizes, reorders models and restores the emptied queue", () => {
  render(app())
  const output = screen.getByLabelText("Output tokens")
  fireEvent.change(output, { target: { value: "0" } })
  expect(b("Run simulation")).toBeDisabled()
  fireEvent.change(output, { target: { value: "900" } })
  click("Add Orbit R1")
  click("Move up Orbit R1")
  click("Move down Orbit R1")
  click("Remove Orbit R1 · Route")
  click("Remove Slate 3.1")
  click("Remove Prism XL")
  click("Remove Swift Mini")
  expect(b("Run simulation")).toBeDisabled()
  click("Restore sample route")
  expect(b("Run simulation")).toBeEnabled()
  click("Route · 3")
  click("Models")
})
it("keeps previous attempts on stop, then bills only the successful retry", () => {
  vi.useFakeTimers()
  try {
    render(app())
    click("Run simulation")
    act(() => vi.advanceTimersByTime(900))
    click("Stop")
    expect(screen.getByText(/429/)).toBeVisible()
    expect(b(/^Edit budget/)).toHaveTextContent("$0.15948")
    click("Retry with services online")
    act(() => vi.advanceTimersByTime(5000))
    expect(b(/^Edit budget/)).toHaveTextContent("$0.17448")
    click("View record")
    click(/#014/)
    click("Edit route")
    expect(screen.getByLabelText("Input tokens")).toHaveValue("12000")
    click("Activity")
    click("Retry")
    expect(b("Stop")).toBeEnabled()
  } finally {
    vi.useRealTimers()
  }
})
it("lets a caller simulate a hard failure or an incompatible request without paying", () => {
  vi.useFakeTimers()
  try {
    render(app())
    fireEvent.click(screen.getByRole("switch"))
    click("Run simulation")
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText("Request failed")).toBeVisible()
    click("Back to route")
    click("Vision")
    click("Run simulation")
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText("Request blocked")).toBeVisible()
    expect(b(/^Edit budget/)).toHaveTextContent("$0.15948")
    click("Route lab")
  } finally {
    vi.useRealTimers()
  }
})
it("validates a spending limit before changing the budget", async () => {
  render(app())
  click(/^Edit budget/)
  const field = await screen.findByLabelText("Spending limit (USD)")
  fireEvent.change(field, { target: { value: "1e6" } })
  expect(b("Save limit")).toBeDisabled()
  fireEvent.change(field, { target: { value: "0.16" } })
  click("Save limit")
  expect(b(/^Edit budget/)).toHaveTextContent("$0.16")
  expect(screen.getByText("No eligible model")).toBeVisible()
})
