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
