import { act, fireEvent, render, screen, cleanup } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { LanguageControl, LocaleProvider } from "../../i18n"
import { PerplexityCase } from "./PerplexityCase"
import { quarryMessages } from "./locale"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  history.replaceState(null, "", "/")
  document.documentElement.lang = "en"
})

it("keeps dictionary keys aligned and localizes the research workspace without discarding a draft", () => {
  expect(Object.keys(quarryMessages.en).sort()).toEqual(Object.keys(quarryMessages["zh-CN"]).sort())
  history.replaceState(null, "", "/?lang=en#/cases/perplexity")
  render(
    <LocaleProvider>
      <LanguageControl />
      <PerplexityCase />
    </LocaleProvider>,
  )
  fireEvent.change(screen.getByRole("textbox", { name: "Research question" }), {
    target: { value: "Nori cost" },
  })
  fireEvent.change(screen.getByRole("combobox", { name: "Website language" }), {
    target: { value: "zh-CN" },
  })
  expect(screen.getByRole("textbox", { name: "研究问题" })).toHaveValue("Nori cost")
  expect(screen.getByRole("table", { name: "工具对比" })).toHaveTextContent("Nori")
  expect(screen.getByRole("table", { name: "工具对比" })).toHaveTextContent("每月费用")
  expect(screen.getByRole("heading", { name: "试点对比" })).toBeVisible()
  expect(screen.getByRole("heading", { name: "哪款 AI 工具适合我们的设计团队？" })).toBeVisible()
})

it("localizes the missing-evidence recovery and retains the user's original question", () => {
  vi.useFakeTimers()
  history.replaceState(null, "", "/?lang=zh-CN#/cases/perplexity")
  render(
    <LocaleProvider>
      <PerplexityCase />
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole("button", { name: "新建研究" }))
  const input = screen.getByRole("textbox", { name: "研究问题" })
  fireEvent.change(input, { target: { value: "海洋洋流" } })
  fireEvent.keyDown(input, { key: "Enter" })
  for (let step = 0; step < 4; step++) act(() => vi.advanceTimersByTime(1300))
  expect(screen.getByRole("heading", { name: "无匹配证据" })).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "编辑问题" }))
  expect(input).toHaveValue("海洋洋流")
})
