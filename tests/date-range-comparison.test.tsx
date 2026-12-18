import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { defaultDateLib } from "react-day-picker"
import { describe, expect, it, vi } from "vitest"
import { DateRangeComparison, type DateRangeComparisonValue } from "@limo-ui/react"

const feb = (day: number, year = 2024) => new Date(year, 1, day)
const march = (day: number, year = 2026) => new Date(year, 2, day)
const status = () => screen.getByRole("status")
const mode = () => screen.getByRole("combobox", { name: /Compare with/ })
const trigger = () => screen.getByRole("button", { name: /^Date range/ })
const dates = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" })
const formatRange = (from: Date, to: Date) => dates.formatRange(from, to).replace(/\s+/g, " ")

async function chooseMode(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(mode())
  await user.click(await screen.findByRole("option", { name }))
}

describe("DateRangeComparison", () => {
  it("uses the immediately preceding inclusive calendar days, including over a DST change", () => {
    const range = { from: march(7), to: march(10) }
    const comparisonRange = { from: march(3), to: march(6) }
    const getMetrics = vi.fn(({ range }: DateRangeComparisonValue) => [
      {
        id: "days",
        label: "Calendar days",
        current: range ? defaultDateLib.differenceInCalendarDays(range.to, range.from) + 1 : 0,
        comparison: 4,
      },
    ])
    render(<DateRangeComparison defaultRange={range} getMetrics={getMetrics} />)

    expect(status()).toHaveTextContent(formatRange(comparisonRange.from, comparisonRange.to))
    expect(getMetrics).toHaveBeenLastCalledWith({ range, mode: "previous-period", comparisonRange })
    const metrics = screen.getByRole("list", { name: "Metrics" })
    expect(metrics).toHaveTextContent("Calendar days")
    expect(metrics).toHaveTextContent("Current4")
    expect(metrics).toHaveTextContent("Previous period4")
  })

  it("clamps Feb 29 to Feb 28 in a non-leap previous year", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const range = { from: feb(28), to: feb(29) }
    render(<DateRangeComparison defaultRange={range} onValueChange={change} />)
    await chooseMode(user, "Previous year")
    expect(status()).toHaveTextContent("Feb 28, 2023")
    expect(change).toHaveBeenCalledExactlyOnceWith({
      range,
      mode: "previous-year",
      comparisonRange: { from: feb(28, 2023), to: feb(28, 2023) },
    })
  })

  it("updates the comparison and host metrics only after applying the draft", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const getMetrics = vi.fn(() => [])
    const range = { from: march(11), to: march(14) }
    render(<DateRangeComparison defaultRange={range} onValueChange={change} getMetrics={getMetrics} />)
    await user.click(trigger())
    const day = (name: RegExp) => within(screen.getByRole("grid")).getByRole("button", { name })
    const committed = within(screen.getByRole("region", { name: "Date range comparison" })).getByRole(
      "status",
    )
    const metricsCalls = getMetrics.mock.calls.length
    await user.click(day(/March 18, 2026/))
    await user.click(day(/March 20, 2026/))
    expect(committed).toHaveTextContent(formatRange(march(7), march(10)))
    expect(change).not.toHaveBeenCalled()
    expect(getMetrics).toHaveBeenCalledTimes(metricsCalls)
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(trigger()).toHaveTextContent(formatRange(range.from, range.to))

    await user.click(trigger())
    await user.click(day(/March 18, 2026/))
    await user.click(day(/March 20, 2026/))
    await user.click(screen.getByRole("button", { name: "Apply" }))
    const next = { from: march(18), to: march(20) }
    const comparisonRange = { from: march(15), to: march(17) }
    expect(change).toHaveBeenCalledExactlyOnceWith({
      range: next,
      mode: "previous-period",
      comparisonRange,
    })
    expect(committed).toHaveTextContent(formatRange(comparisonRange.from, comparisonRange.to))
    expect(getMetrics).toHaveBeenLastCalledWith({ range: next, mode: "previous-period", comparisonRange })
  })

  it("can turn comparison off independently of the date and hides comparison metrics", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const range = { from: march(11), to: march(11) }
    render(
      <DateRangeComparison
        range={range}
        onValueChange={change}
        getMetrics={() => [{ id: "orders", label: "Orders", current: "146", comparison: "131" }]}
      />,
    )
    expect(status()).toHaveTextContent("Mar 10, 2026")
    await chooseMode(user, "Off")
    expect(status()).toHaveTextContent("Comparison off")
    const metrics = within(screen.getByRole("list", { name: "Metrics" }))
    expect(metrics.getByText("146")).toBeVisible()
    expect(metrics.queryByText("131")).toBeNull()
    expect(change).toHaveBeenCalledExactlyOnceWith({ range, mode: "off", comparisonRange: null })
  })

  it("requests controlled mode and range changes without displaying them until accepted", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const range = { from: march(11), to: march(14) }
    const { rerender } = render(<DateRangeComparison mode="off" range={range} onValueChange={change} />)
    await chooseMode(user, "Previous year")
    expect(status()).toHaveTextContent("Comparison off")
    expect(change).toHaveBeenLastCalledWith({
      range,
      mode: "previous-year",
      comparisonRange: { from: march(11, 2025), to: march(14, 2025) },
    })

    await user.click(trigger())
    const picker = screen.getByRole("dialog", { name: "Date range" })
    await user.click(within(picker).getByRole("button", { name: /March 15, 2026/ }))
    await user.click(within(picker).getByRole("button", { name: /March 17, 2026/ }))
    await user.click(within(picker).getByRole("button", { name: "Apply" }))
    expect(change).toHaveBeenLastCalledWith({
      range: { from: march(15), to: march(17) },
      mode: "off",
      comparisonRange: null,
    })
    expect(trigger()).toHaveTextContent(formatRange(range.from, range.to))

    rerender(<DateRangeComparison range={range} mode="previous-year" onValueChange={change} />)
    expect(status()).toHaveTextContent(formatRange(march(11, 2025), march(14, 2025)))
    await waitFor(() => expect(mode()).toHaveTextContent("Previous year"))
  })

  it("handles missing and reversed ranges without throwing or inventing dates", () => {
    const { rerender } = render(<DateRangeComparison range={null} />)
    expect(trigger()).toHaveTextContent("Choose dates")
    expect(status()).toHaveTextContent("No comparison range")
    rerender(<DateRangeComparison range={{ from: new Date(NaN), to: march(2) }} />)
    expect(status()).toHaveTextContent("No comparison range")
    rerender(<DateRangeComparison range={{ from: march(4), to: march(1) }} />)
    expect(status()).toHaveTextContent(formatRange(feb(25, 2026), feb(28, 2026)))
  })
})
