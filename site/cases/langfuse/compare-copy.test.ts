import { createElement } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Compare, Evaluation, Trends } from "./Compare"
import { compareCopy } from "./compare-copy"
import { traces } from "./model"

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }))

it("provides a nonempty translation for every comparison, metric and evaluation key", () => {
  const zh = compareCopy["zh-CN"]
  expect(Object.keys(zh).sort()).toEqual(Object.keys(compareCopy.en).sort())
  expect(Object.keys(zh.chart).sort()).toEqual(Object.keys(compareCopy.en.chart).sort())
  const { differences, ...labels } = zh
  expect(differences(1)).toContain("1 次调用")
  expect(compareCopy.en.differences(1)).toContain("1 call ·")
  for (const value of [...Object.values(labels), ...Object.values(zh.chart)]) {
    if (typeof value === "string") expect(value).toMatch(/\p{Script=Han}/u)
    if (typeof value === "function") expect(value("X")).toMatch(/\p{Script=Han}/u)
  }
  expect(zh).toMatchObject({ Good: "好评", Poor: "差评", Success: "成功", Error: "错误" })
})

it("keeps an open evaluation draft and saves the canonical rating after a language switch", () => {
  const props = { trace: traces[0], save: vi.fn() }
  const { rerender } = render(createElement(Evaluation, { ...props, locale: "en" }))
  click("Evaluate")
  fireEvent.click(screen.getByRole("radio", { name: "Poor" }))
  fireEvent.change(screen.getByLabelText("Review note"), { target: { value: "Missing price" } })
  rerender(createElement(Evaluation, { ...props, locale: "zh-CN" }))
  expect(screen.getByRole("radio", { name: "差评" })).toBeChecked()
  expect(screen.getByLabelText("评测备注")).toHaveValue("Missing price")
  click("保存评测")
  expect(props.save).toHaveBeenCalledWith(traces[0].id, "Poor", "Missing price")
})

it("uses only supplied traces, preserves ratings and disables a missing baseline", () => {
  const choose = vi.fn()
  const rows = [traces[0], traces[2]]
  const scores = { [rows[0].id]: { rating: "Poor" as const, note: "Missing price" } }
  const props = { trace: rows[0], traces: rows, scores, choose }
  const view = render(createElement(Compare, { ...props, traces: [rows[0]], locale: "zh-CN" }))
  expect(screen.getByRole("button", { name: "对比" })).toBeDisabled()
  view.rerender(createElement(Compare, { ...props, locale: "zh-CN" }))
  click("对比")
  expect(screen.getByRole("dialog")).toHaveTextContent("错误")
  expect(screen.getByRole("dialog")).toHaveTextContent("差评")
  const calls = rows[0].spans.filter((span) => ["Model", "Tool"].includes(span.kind))
  const table = screen.getByRole("table", { name: calls.length + " 次调用 · 当前值减去基准值" })
  expect(table.querySelectorAll("tbody tr")).toHaveLength(calls.length)
  view.rerender(createElement(Compare, { ...props, locale: "en" }))
  expect(screen.getByRole("dialog")).toHaveTextContent("Poor")
  expect(screen.getByRole("table", { name: calls.length + " calls · current minus baseline" })).toBe(table)
  view.rerender(createElement(Compare, { ...props, locale: "zh-CN" }))
  click("打开基准")
  expect(choose).toHaveBeenCalledWith(rows[1].id)
})

it("keeps the selected measure when the chart is translated", () => {
  const choose = vi.fn()
  const rows = traces.slice(0, 2)
  const { rerender } = render(createElement(Trends, { rows, choose, locale: "en" }))
  click("Metrics")
  fireEvent.click(screen.getByRole("radio", { name: "Cost" }))
  rerender(createElement(Trends, { rows, choose, locale: "zh-CN" }))
  expect(screen.getByRole("radio", { name: "成本" })).toBeChecked()
  expect(screen.getByRole("group", { name: "按开始时间查看成本图表" })).toBeVisible()
  fireEvent.click(screen.getByText("查看数值"))
  expect(screen.getByRole("table", { name: "按开始时间查看成本数据表" })).toBeVisible()
  expect(screen.getByRole("columnheader", { name: "数值" })).toBeVisible()
})
