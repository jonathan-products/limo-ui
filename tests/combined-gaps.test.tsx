import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { CombinedChart } from "../src/applications/report-charts"

it("anchors focus on the interval when a descendant is pressed without committing a selection", () => {
  const select = vi.fn()
  const data = [{ label: "May", value: 10, comparison: 14 }]
  render(<CombinedChart label="Orders" data={data} onSelect={select} />)
  const may = screen.getByLabelText("May: 10, 14")
  const hit = may.querySelector('rect[fill="transparent"]')!
  fireEvent.mouseDown(hit, { button: 2 })
  expect(may).not.toHaveFocus()
  fireEvent.mouseDown(hit, { button: 0 })
  expect(may).toHaveFocus()
  expect(select).not.toHaveBeenCalled()
  fireEvent.click(hit)
  expect(select).toHaveBeenCalledExactlyOnceWith(data[0], 0)
})

it("reserves every interval, breaks the line and exposes missing values separately from zero", async () => {
  const user = userEvent.setup()
  const data = [
    { label: "May", value: null, comparison: 40 },
    { label: "June", value: 0, comparison: null },
    { label: "July", value: 18, comparison: 32 },
    { label: "August", value: null },
  ]
  const select = vi.fn()
  const formatValue = vi.fn((n: number) => "$" + n)
  const { container } = render(
    <CombinedChart label="Orders" data={data} formatValue={formatValue} onSelect={select} />,
  )
  const may = screen.getByLabelText("May: No data, $40")
  expect(may.querySelector(".limo-chart-gap")).not.toBeNull()
  expect(container.querySelectorAll(".limo-combined-bar")).toHaveLength(2)
  expect(
    container.querySelector("path.limo-chart-comparison")?.getAttribute("d")?.match(/M/g),
  ).toHaveLength(2)
  await user.hover(may)
  expect(screen.getByRole("tooltip")).toHaveTextContent("May: No data · Comparison: $40")
  await user.unhover(may)
  await user.tab()
  await user.tab()
  const june = screen.getByLabelText("June: $0, No data")
  expect(june).toHaveFocus()
  expect(screen.getByRole("tooltip")).toHaveTextContent("June: $0 · Comparison: No data")
  await user.keyboard("{Enter}")
  expect(select).toHaveBeenCalledWith(data[1], 1)
  await user.click(screen.getByLabelText("August: No data, No data"))
  expect(select.mock.calls.at(-1)?.[0]).toBe(data[3])
  expect(formatValue.mock.calls.every(([value]) => Number.isFinite(value))).toBe(true)
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
  expect(container.querySelectorAll("tbody tr")).toHaveLength(4)
})
