import { act, fireEvent, render, screen, cleanup } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { LanguageControl, LocaleProvider } from "../../i18n"
import { V0Case } from "./V0Case"
import { Dashboard } from "./Dashboard"
import { v0Messages } from "./locale"
import { seed } from "./model"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  history.replaceState(null, "", "/")
  document.documentElement.lang = "en"
})

it("keeps dictionary keys aligned and changes the dashboard language without resetting filters", () => {
  expect(Object.keys(v0Messages.en).sort()).toEqual(Object.keys(v0Messages["zh-CN"]).sort())
  history.replaceState(null, "", "/?lang=en#/cases/v0")
  render(
    <LocaleProvider>
      <LanguageControl />
      <Dashboard design={seed[1].design} />
    </LocaleProvider>,
  )
  fireEvent.change(screen.getByLabelText("Reporting period"), { target: { value: "7" } })
  fireEvent.change(screen.getByLabelText("Filter orders"), { target: { value: "Pending" } })
  fireEvent.change(screen.getByRole("combobox", { name: "Website language" }), {
    target: { value: "zh-CN" },
  })
  expect(screen.getByLabelText("报告周期")).toHaveValue("7")
  expect(screen.getByLabelText("筛选订单")).toHaveValue("Pending")
  expect(screen.getByRole("heading", { name: "店铺概览" })).toBeVisible()
  expect(screen.getByRole("table", { name: "最近订单" })).toHaveTextContent("待处理")
  expect(screen.getByRole("table", { name: "最近订单" })).not.toHaveTextContent("已付款")
})

it("localizes a failed build, recovers the original prompt, and preserves it while switching language", () => {
  vi.useFakeTimers()
  history.replaceState(null, "", "/?lang=zh-CN#/cases/v0")
  render(
    <LocaleProvider>
      <LanguageControl />
      <V0Case />
    </LocaleProvider>,
  )
  const input = screen.getByLabelText("描述修改")
  fireEvent.change(input, { target: { value: "部署服务器" } })
  fireEvent.click(screen.getByRole("button", { name: "发送消息" }))
  act(() => vi.advanceTimersByTime(1000))
  expect(screen.getByRole("alert")).toHaveTextContent("试试")
  fireEvent.click(screen.getByRole("button", { name: "编辑请求" }))
  expect(input).toHaveValue("部署服务器")
  fireEvent.change(screen.getByRole("combobox", { name: "网站语言" }), { target: { value: "en" } })
  expect(screen.getByLabelText("Describe a change")).toHaveValue("部署服务器")
})
