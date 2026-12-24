import { LimoLocaleProvider } from "@limo-ui/react"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Agents, Log, Reviews } from "./Team"
import { initial, reduce } from "./dispatch"

function workspace() {
  return { desk: initial, send: vi.fn(), inspect: vi.fn() }
}
const button = (name: RegExp | string) => screen.getByRole("button", { name })
it("keeps the selected agent across translations and opens the matching handoff", () => {
  const desk = workspace()
  const network = (locale: "en" | "zh-CN") => (
    <LimoLocaleProvider locale={locale}>
      <Agents {...desk} locale={locale} />
    </LimoLocaleProvider>
  )
  const { rerender } = render(network("en"))
  fireEvent.click(button(/^Rook/))
  const selected = button(/^Rook/)
  rerender(network("zh-CN"))
  expect(button(/^Rook/)).toBe(selected)
  expect(selected).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("region", { name: "智能体详情" })).toBeVisible()
  fireEvent.click(button("查看运行 8"))
  expect(desk.inspect).toHaveBeenCalledWith(211, 8)
  fireEvent.click(button(/^Echo/))
  expect(screen.getByText("暂无交接记录")).toBeVisible()
  fireEvent.click(button(/lab-03/))
  expect(desk.send).toHaveBeenCalledWith({ type: "power", agent: "Echo" })
  rerender(network("en"))
  expect(button(/^Echo/)).toHaveAttribute("aria-pressed", "true")
})
it("keeps the reviewed revision and expanded plan across translations", () => {
  const desk = workspace()
  const { rerender } = render(<Reviews {...desk} locale="en" />)
  fireEvent.click(button(/TD-208/))
  fireEvent.click(screen.getByText("Review details"))
  rerender(<Reviews {...desk} locale="zh-CN" />)
  expect(button(/TD-208/)).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("table")).toBeVisible()
  rerender(<Reviews {...desk} locale="en" />)
  fireEvent.click(button("Reject"))
  expect(desk.send).toHaveBeenCalledWith({ type: "reject", run: 4 })
  const next = reduce(initial, { type: "reject", run: 4 })
  rerender(<Reviews {...desk} desk={next} locale="en" />)
  expect(button(/TD-205/)).toHaveAttribute("aria-pressed", "true")
  fireEvent.click(screen.getByRole("radio", { name: "Reviewed" }))
  rerender(<Reviews {...desk} desk={next} locale="zh-CN" />)
  expect(screen.getByRole("radio", { name: "已处理" })).toHaveAttribute("aria-checked", "true")
  expect(button(/TD-208/)).toBeVisible()
})
it("keeps searches and exact run targets across language switches", () => {
  const desk = workspace()
  const { rerender } = render(<Log {...desk} locale="zh-CN" />)
  fireEvent.change(screen.getByRole("searchbox", { name: "搜索运行记录" }), { target: { value: "TD-211" } })
  rerender(<Log {...desk} locale="en" />)
  expect(screen.getByRole("searchbox")).toHaveValue("TD-211")
  fireEvent.click(button(/^Run 3 /))
  expect(desk.inspect).toHaveBeenCalledWith(211, 3)
  rerender(<Reviews {...desk} locale="zh-CN" />)
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "missing" } })
  expect(screen.getByText("没有匹配的审阅请求")).toBeVisible()
  rerender(<Reviews {...desk} locale="en" />)
  fireEvent.click(button("Clear search"))
  fireEvent.click(screen.getByRole("radio", { name: "All" }))
  expect(screen.getByText("4 requests")).toBeVisible()
  fireEvent.click(button("Approve"))
  expect(desk.send).toHaveBeenCalledWith({ type: "approve", run: 6 })
})

it("provides both languages for every team view string", async () => {
  const { teamWords } = await import("./teamWords")
  expect(Object.keys(teamWords.en).sort()).toEqual(Object.keys(teamWords["zh-CN"]).sort())
  expect(teamWords.en.duration(12)).toBe("12s before handoff")
  expect(teamWords["zh-CN"].duration(12)).toBe("交接前已运行 12 秒")
})
