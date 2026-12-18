import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { CombinedChart, DonutChart, Heatmap, ScatterChart } from "../src/applications/reporting"

const data = [
  { label: "May", value: 35, comparison: 40, x: 4 },
  { label: "June", value: 65, comparison: 70, x: 9 },
]

it("previews both series, restores keyboard focus after hover and dismisses without selecting", async () => {
  const select = vi.fn()
  const user = userEvent.setup()
  render(<CombinedChart label="Sales" data={data} formatValue={(n) => "$" + n} onSelect={select} />)
  const [may, june] = screen.getAllByRole("button")
  await user.tab()
  expect(screen.getByRole("tooltip")).toHaveTextContent("May: $35 · Comparison: $40")
  await user.hover(june)
  expect(screen.getByRole("tooltip")).toHaveTextContent("June: $65")
  expect(june).toHaveAttribute("data-active")
  await user.unhover(june)
  expect(may).toHaveAttribute("data-active")
  await user.keyboard("{Escape}")
  expect(screen.queryByRole("tooltip")).toBeNull()
  expect(may).toHaveFocus()
  expect(select).not.toHaveBeenCalled()
  await user.keyboard("{Enter}")
  expect(select).toHaveBeenCalledTimes(1)
})

it("exposes the exact pair on touch and closes on outside press or data removal", async () => {
  const { rerender } = render(<ScatterChart label="Sales" data={data} />)
  const may = screen.getByLabelText("May: 35")
  await userEvent.pointer({ keys: "[TouchA]", target: may })
  expect(screen.getByRole("tooltip")).toHaveTextContent("May: 35 · X: 4")
  fireEvent.pointerDown(document.body)
  expect(screen.queryByRole("tooltip")).toBeNull()
  fireEvent.click(may)
  rerender(<ScatterChart label="Sales" data={[data[1]]} />)
  expect(screen.queryByRole("tooltip")).toBeNull()
})

it("links chart inspection to the table, including the share of a donut", async () => {
  const user = userEvent.setup()
  render(<DonutChart label="Sales" data={data} />)
  await user.click(screen.getByText("View values"))
  await user.hover(screen.getByRole("cell", { name: "35" }))
  expect(screen.getByRole("tooltip")).toHaveTextContent("May: 35 · 35%")
  expect(screen.getByLabelText("May: 35")).toHaveAttribute("data-active")
})

it("keeps matrix values available to keyboard users without stopping on missing data", async () => {
  render(<Heatmap label="Sales" columns={["May", "June"]} rows={[{ label: "AM", values: [null, 65] }]} />)
  await userEvent.tab()
  expect(screen.getByRole("cell", { name: "65" })).toHaveFocus()
})
