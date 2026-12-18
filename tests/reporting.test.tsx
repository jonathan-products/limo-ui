import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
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
