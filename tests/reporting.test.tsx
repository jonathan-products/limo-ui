import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale.js"
import {
  BarChart,
  CombinedChart,
  DonutChart,
  Heatmap,
  LineChart,
  RegionMap,
  RetentionCohortTable,
  ScatterChart,
  WaterfallChart,
} from "../src/applications/reporting"

const data = [
  { label: "Mon", value: 8 },
  { label: "Tue", value: -5 },
  { label: "Wed", value: 4 },
]
it("reports signed values in textual equivalents and allows keyboard inspection", async () => {
  const select = vi.fn()
  render(<BarChart label="Week" data={data} onSelect={select} />)
  const user = userEvent.setup()
  await user.tab()
  expect(screen.getByRole("button", { name: "Mon: 8" })).toHaveFocus()
  await user.keyboard("{Enter}")
  expect(select).toHaveBeenCalledWith(data[0], 0)
  await user.click(screen.getByText("View values"))
  expect(screen.getByRole("table")).toHaveTextContent("-5")
})

it("handles empty, invalid and negative-only data safely", () => {
  const { rerender, container } = render(
    <LineChart label="Wheel" data={[{ label: "Invalid", value: NaN }]} />,
  )
  expect(screen.getByText("No data available")).toBeVisible()
  rerender(<DonutChart label="Wheel" data={[{ label: "Invalid", value: -3 }]} />)
  expect(screen.getByText("No data available")).toBeVisible()
  rerender(<WaterfallChart label="Week" data={data} />)
  expect(screen.getByLabelText("Tue: -5")).toBeVisible()
  expect(container.innerHTML).not.toContain("NaN")
})

it("shows both series and individual x positions", () => {
  const { rerender, container } = render(
    <CombinedChart label="Week" data={[{ ...data[0], comparison: 3 }]} />,
  )
  expect(screen.getByLabelText("Mon: 8, 3")).toBeVisible()
  rerender(<ScatterChart label="Week" data={[{ ...data[0], x: 12 }]} />)
  expect(screen.getByLabelText("Mon: 8")).toBeVisible()
  expect(container.querySelector("circle")).toHaveAttribute("cx")
})

it("renders matrix values, missing cohorts, and region selection", async () => {
  const onSelect = vi.fn()
  render(
    <>
      <Heatmap
        label="Traffic"
        columns={["Morning", "Evening"]}
        rows={[{ label: "Monday", values: [4, 8] }]}
      />
      <RetentionCohortTable
        label="Retention"
        columns={["Week 0", "Week 1"]}
        cohorts={[{ label: "June 1", size: 10, values: [10, null] }]}
      />
      <RegionMap
        label="Districts"
        viewBox="0 0 100 80"
        regions={[{ ...data[0], path: "M 5 5 H 80 V 50 H 5 Z" }]}
        onSelect={onSelect}
      />
    </>,
  )
  expect(within(screen.getByRole("table", { name: "Traffic" })).getByText("8")).toBeVisible()
  expect(within(screen.getByRole("table", { name: "Retention" })).getByText("100%")).toBeVisible()
  expect(screen.getByText("—")).toHaveAttribute("aria-label", "Unavailable")
  await userEvent.click(screen.getByRole("button", { name: "Mon: 8" }))
  expect(onSelect).toHaveBeenCalledOnce()
})

it("localizes chart controls, exact data, labels and focus while retaining stable datum identity", () => {
  const select = vi.fn()
  const first = { id: "mon", label: "Monday", value: 12345, comparison: 8 }
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <CombinedChart label="Host title" data={[first]} onSelect={select} />
    </LimoLocaleProvider>,
  )
  const mark = screen.getByRole("button", { name: "Monday: 12345, 8" })
  fireEvent.focus(mark)
  expect(screen.getByRole("tooltip")).toHaveTextContent("Comparison: 8")
  const localized = { ...first, label: "周一" }
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <CombinedChart label="Host title" data={[localized]} onSelect={select} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "周一：12,345，8" })).toBe(mark)
  expect(screen.getByRole("tooltip")).toHaveTextContent("对比值：8")
  expect(mark).toHaveAttribute("data-active")
  expect(screen.getByRole("group", { name: "Host title图表" })).toBeVisible()
  fireEvent.click(screen.getByText("查看数值"))
  expect(screen.getByRole("table", { name: "Host title数值表" })).toHaveTextContent("12,345")
  expect(screen.getByRole("columnheader", { name: "对比值" })).toBeVisible()
  fireEvent.keyDown(mark, { key: "Enter" })
  expect(select).toHaveBeenCalledExactlyOnceWith(localized, 0)
})

it("keeps caller number/label formatters and translates stock matrix, missing data and map labels", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <Heatmap
        label="Host heatmap"
        columns={["Raw column"]}
        rows={[{ label: "Raw row", values: [null] }]}
      />
      <RetentionCohortTable
        label="Host retention"
        columns={["Raw week"]}
        cohorts={[{ label: "Raw cohort", size: 1000, values: [500] }]}
        formatPercent={(percent) => percent + " custom"}
      />
      <RegionMap
        label="Host map"
        regions={[{ label: "Raw region", value: 42, path: "M 5 5 H 80 V 50 H 5 Z" }]}
        viewBox="0 0 100 100"
        formatValue={(value) => value + " units"}
      />
      <LineChart label="Empty chart" data={[]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("时段")).toBeVisible()
  expect(screen.getByLabelText("不可用")).toBeVisible()
  expect(screen.getByText("同期群")).toBeVisible()
  expect(screen.getByText("1,000")).toBeVisible()
  expect(screen.getByText("50 custom")).toBeVisible()
  expect(screen.getByRole("group", { name: "Host map地图" })).toBeVisible()
  expect(screen.getByRole("img", { name: "Raw region：42 units" })).toBeVisible()
  expect(screen.getByText("暂无数据")).toBeVisible()
})
