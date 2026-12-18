import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { DateRangePicker, type DateRangePickerValue } from "@limo-ui/react"

const feb = (day: number) => new Date(2026, 1, day)
const mar = (day: number) => new Date(2026, 2, day)
const day = (date: RegExp) => within(screen.getByRole("grid")).getByRole("button", { name: date })
const trigger = () => screen.getByRole("button", { name: /^Date range/ })
const apply = () => screen.getByRole("button", { name: "Apply" })
const cancel = () => screen.getByRole("button", { name: "Cancel" })
const base = { defaultMonth: feb(1), today: feb(5) }

describe("DateRangePicker", () => {
  it("applies a cross-month range only after confirmation and returns focus", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<DateRangePicker {...base} onValueChange={change} />)
    await user.click(trigger())
    expect(apply()).toBeDisabled()
    await user.click(day(/February 27, 2026/))
    await user.click(screen.getByRole("button", { name: /next month/i }))
    await user.click(day(/March 3, 2026/))
    expect(change).not.toHaveBeenCalled()
    expect(trigger()).toHaveAccessibleName("Date range Choose dates")
    expect(day(/March 2, 2026/).closest("td")).toHaveClass("limo-calendar-range_middle")
    expect(day(/March 3, 2026/).closest("td")).toHaveClass("limo-calendar-range_end")
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: feb(27), to: mar(3) })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(trigger()).toHaveTextContent("Feb 27")
    expect(trigger()).toHaveTextContent("Mar 3")
    expect(trigger()).toHaveFocus()
  })

  it("uses the same date as both endpoints when it is selected twice", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<DateRangePicker {...base} onValueChange={change} />)
    await user.click(trigger())
    await user.click(day(/February 7, 2026/))
    expect(apply()).toBeDisabled()
    await user.click(day(/February 7, 2026/))
    expect(day(/February 7, 2026/).closest("td")).toHaveClass(
      "limo-calendar-range_start",
      "limo-calendar-range_end",
    )
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: feb(7), to: feb(7) })
    expect(trigger()).toHaveTextContent("Feb 7, 2026")
  })

  it("discards an edit on Escape, explicit cancellation, outside press, and trigger close", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const committed = { from: feb(10), to: feb(13) }
    render(
      <>
        <DateRangePicker {...base} defaultValue={committed} onValueChange={change} />
        <button type="button">Outside</button>
      </>,
    )
    for (const close of [
      () => user.keyboard("{Escape}"),
      () => user.click(cancel()),
      () => user.click(screen.getByRole("button", { name: "Outside" })),
      () => user.click(trigger()),
    ]) {
      await user.click(trigger())
      expect(day(/February 10, 2026/).closest("td")).toHaveAttribute("aria-selected", "true")
      await user.click(day(/February 15, 2026/))
      await user.click(day(/February 20, 2026/))
      await close()
      expect(screen.queryByRole("dialog")).toBeNull()
      expect(trigger()).toHaveTextContent(/Feb 10.*13, 2026/)
    }
    expect(change).not.toHaveBeenCalled()
  })

  it("starts keyboard navigation on the first selected date and orders reversed input", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <DateRangePicker {...base} defaultValue={{ from: feb(10), to: feb(12) }} onValueChange={change} />,
    )
    await user.tab()
    await user.keyboard("{Enter}")
    await waitFor(() => expect(day(/February 10, 2026/)).toHaveFocus())
    await user.keyboard("{ArrowLeft}{Enter}{ArrowLeft}{Enter}")
    expect(day(/February 8, 2026/).closest("td")).toHaveClass("limo-calendar-range_start")
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: feb(8), to: feb(9) })
  })

  it("blocks disabled endpoints and spans crossing unavailable dates", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<DateRangePicker {...base} disabledDates={feb(9)} onValueChange={change} />)
    await user.click(trigger())
    expect(day(/February 9, 2026/)).toBeDisabled()
    await user.click(day(/February 7, 2026/))
    await user.click(day(/February 10, 2026/))
    expect(
      screen.getByText("That range includes an unavailable date.").closest('[role="status"]'),
    ).toBeVisible()
    expect(apply()).toBeDisabled()
    await user.click(day(/February 11, 2026/))
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: feb(10), to: feb(11) })
  })

  it.each([
    { kind: "a start-only range", disabledDates: { from: new Date(2026, 1, 9, 18) } },
    {
      kind: "an end-only range in a mixed array",
      disabledDates: [{ from: undefined, to: new Date(2026, 1, 9, 18) }, [feb(20)]],
    },
  ])("checks the whole selection against $kind", async ({ disabledDates }) => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<DateRangePicker {...base} disabledDates={disabledDates} onValueChange={change} />)
    await user.click(trigger())
    expect(day(/February 9, 2026/)).toBeDisabled()
    await user.click(day(/February 7, 2026/))
    await user.click(day(/February 10, 2026/))
    expect(apply()).toBeDisabled()
    expect(screen.getByText("That range includes an unavailable date.")).toBeVisible()
    expect(change).not.toHaveBeenCalled()
  })

  it("allows a range across an exclusive interval with no days between its endpoints", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const emptyInterval = { after: new Date(2026, 1, 8, 18), before: new Date(2026, 1, 9, 9) }
    render(<DateRangePicker {...base} disabledDates={emptyInterval} onValueChange={change} />)
    await user.click(trigger())
    expect(day(/February 8, 2026/)).toBeEnabled()
    expect(day(/February 9, 2026/)).toBeEnabled()
    await user.click(day(/February 7, 2026/))
    await user.click(day(/February 10, 2026/))
    expect(apply()).toBeEnabled()
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: feb(7), to: feb(10) })
  })

  it("keeps the endpoints of a nonempty exclusive interval selectable", async () => {
    const user = userEvent.setup()
    render(<DateRangePicker {...base} disabledDates={{ after: feb(8), before: feb(10) }} />)
    await user.click(trigger())
    const start = day(/February 8, 2026/)
    const end = day(/February 10, 2026/)
    expect(start).toBeEnabled()
    expect(end).toBeEnabled()
    expect(day(/February 9, 2026/)).toBeDisabled()
    await user.click(start)
    await user.click(end)
    expect(apply()).toBeDisabled()
  })

  it("matches an interval by calendar day when an endpoint falls on a midnight clock change", async () => {
    const user = userEvent.setup()
    const after = new Date(2018, 10, 4)
    const before = new Date(2018, 10, 6)
    render(<DateRangePicker defaultMonth={after} disabledDates={{ after, before }} />)
    await user.click(trigger())
    expect(day(/November 4, 2018/)).toBeEnabled()
    expect(day(/November 5, 2018/)).toBeDisabled()
    expect(day(/November 6, 2018/)).toBeEnabled()
  })

  it("leaves controlled state with the caller and validates current constraints", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const value: DateRangePickerValue = { from: feb(7), to: feb(10) }
    const { rerender } = render(<DateRangePicker {...base} value={null} onValueChange={change} />)
    await user.click(trigger())
    await user.click(day(/February 7, 2026/))
    await user.click(day(/February 10, 2026/))
    rerender(<DateRangePicker {...base} value={null} disabledDates={feb(8)} onValueChange={change} />)
    expect(apply()).toBeDisabled()
    await user.click(cancel())
    rerender(<DateRangePicker {...base} value={null} onValueChange={change} />)
    await user.click(trigger())
    await user.click(day(/February 7, 2026/))
    await user.click(day(/February 10, 2026/))
    await user.click(apply())
    expect(change).toHaveBeenCalledExactlyOnceWith(value)
    expect(trigger()).toHaveTextContent("Choose dates")
    rerender(<DateRangePicker {...base} value={value} onValueChange={change} />)
    expect(trigger()).toHaveTextContent(/Feb 7.*10, 2026/)
  })
})
