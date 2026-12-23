import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it } from "vitest"
import { RunTrace, TraceFlameGraph, type RunTraceProps, type TraceFlameGraphProps } from "@limo-ui/react"

const spans = [
  { id: "root", name: "Query", startMs: 0, durationMs: 1800, status: "complete" },
  { id: "child", parentId: "root", name: "Lookup", startMs: 25, durationMs: 1200, status: "error" },
  { id: "other", name: "Write", startMs: 1750, durationMs: 25, status: "running" },
] as const

it("matches optional aliases without displaying them or merging unrelated keywords", () => {
  const localized = spans.map((span) =>
    span.id === "child" ? { ...span, keywords: ["查询失败", "Fetch error"] as const } : span,
  )
  const { rerender } = render(<RunTrace title="Run" spans={localized} />)
  const field = screen.getByRole("searchbox")
  fireEvent.change(field, { target: { value: "  FETCH Error  " } })
  expect(screen.getByRole("status")).toHaveTextContent("2 of 3 spans")
  expect(screen.getByRole("button", { name: "Query Complete" })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Lookup Error" })).toBeInTheDocument()
  expect(screen.queryByText(/查询失败/)).toBeNull()
  fireEvent.change(field, { target: { value: "失败 fetch" } })
  expect(screen.getByRole("status")).toHaveTextContent("No spans match")
  fireEvent.change(field, { target: { value: "查询失败" } })
  expect(screen.getByRole("status")).toHaveTextContent("2 of 3 spans")
  rerender(<RunTrace title="Run" spans={spans} />)
  expect(screen.getByRole("status")).toHaveTextContent("No spans match")
})
const runLabels: RunTraceProps["labels"] = {
  status: { error: "失败", complete: "完成" },
  count: (total, visible) => (total ? `显示 ${visible} / ${total}` : "尚无记录"),
  filter: "查找调用",
  filterPlaceholder: "输入名称或状态",
  elapsed: "耗时",
  spans: "调用列表",
  details: "调用详情",
  start: "开始",
  duration: "时长",
  parent: "上级",
  timing: (start, duration, parent) => `${start} 开始，持续 ${duration}${parent ? "，来自 " + parent : ""}`,
}

it("changes trace copy in place without losing the selected span, search or focus", () => {
  const { rerender } = render(<RunTrace title="Run" spans={spans} />)
  const field = screen.getByRole("searchbox", { name: "Filter spans" })
  fireEvent.change(field, { target: { value: "ERROR" } })
  const child = screen.getByRole("button", { name: "Lookup Error" })
  fireEvent.click(child)
  field.focus()
  rerender(<RunTrace title="Run" spans={spans} labels={runLabels} />)
  expect(screen.getByRole("searchbox", { name: "查找调用" })).toHaveFocus()
  expect(field).toHaveAttribute("placeholder", "输入名称或状态")
  expect(field).toHaveValue("ERROR")
  expect(screen.getByRole("status")).toHaveTextContent("显示 2 / 3")
  expect(screen.getByRole("list", { name: "调用列表" })).toHaveTextContent("Query 完成")
  expect(screen.getByText("耗时")).toBeInTheDocument()
  expect(child).toHaveAccessibleName("Lookup 失败")
  expect(child).toHaveAccessibleDescription("25 ms 开始，持续 1.2 s，来自 Query")
  expect(child).toHaveAttribute("aria-pressed", "true")
  const details = screen.getByRole("region", { name: "调用详情" })
  for (const label of ["开始", "时长", "上级", "失败"])
    expect(within(details).getByText(label)).toBeVisible()
  rerender(<RunTrace title="Run" spans={spans} />)
  expect(child).toHaveAccessibleName("Lookup Error")
  expect(child).toHaveAttribute("aria-pressed", "true")
  expect(field).toHaveValue("ERROR")
})

it("recomputes localized status matches, ancestors and empty counts when labels change", () => {
  const { rerender } = render(<RunTrace title="Run" spans={spans} />)
  const field = screen.getByRole("searchbox")
  fireEvent.change(field, { target: { value: "失败" } })
  expect(screen.getByRole("status")).toHaveTextContent("No spans match")
  rerender(<RunTrace title="Run" spans={spans} labels={runLabels} />)
  expect(screen.getByRole("button", { name: "Query 完成" })).toHaveAccessibleDescription(
    "0 ms 开始，持续 1.8 s",
  )
  expect(screen.getByRole("button", { name: "Lookup 失败" })).toBeVisible()
  fireEvent.change(field, { target: { value: "Running" } })
  expect(screen.getByRole("button", { name: "Write Running" })).toBeVisible()
  fireEvent.change(field, { target: { value: "unknown" } })
  expect(screen.getByRole("status")).toHaveTextContent("显示 0 / 3")
  rerender(<RunTrace title="Run" spans={[]} labels={runLabels} />)
  expect(screen.getByRole("status")).toHaveTextContent("尚无记录")
})

const flameLabels: TraceFlameGraphProps["labels"] = {
  empty: "暂无调用",
  spans: (label) => label + "列表",
  timing: (label) => label + "计时",
  startedAt: (start) => "开始于 " + start,
  viewSpans: "展开列表",
  span: "调用",
  start: "开始 (ms)",
  duration: "时长 (ms)",
}

it("keeps the selected flame bar and expanded timing table when labels change", () => {
  const bars = [{ id: "lookup", label: "Lookup", start: 25, duration: 1200 }]
  const { rerender } = render(<TraceFlameGraph label="任务" spans={bars} />)
  const bar = screen.getByRole("button", { name: "Lookup, 1200 ms" })
  fireEvent.click(bar)
  fireEvent.click(screen.getByText("View spans"))
  expect(screen.getByRole("status")).toHaveTextContent("Started at 25 ms")
  rerender(<TraceFlameGraph label="任务" spans={bars} labels={flameLabels} />)
  expect(screen.getByRole("list", { name: "任务列表" })).toContainElement(bar)
  expect(bar).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("status")).toHaveTextContent("开始于 25 ms")
  expect(screen.getByText("展开列表")).toBeVisible()
  const table = screen.getByRole("table", { name: "任务计时" })
  for (const name of ["调用", "开始 (ms)", "时长 (ms)"])
    expect(within(table).getByRole("columnheader", { name })).toBeVisible()
  rerender(<TraceFlameGraph label="任务" spans={[]} labels={flameLabels} />)
  expect(screen.getByText("暂无调用")).toBeVisible()
})
