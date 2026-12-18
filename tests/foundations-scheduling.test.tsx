import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { DatePicker, TimePicker, TimeZonePicker } from "../src/foundations/scheduling"

const december = new Date(2026, 11, 1)

it("selects one date, submits its local calendar value and returns focus", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <form data-testid="form">
      <DatePicker label="Start date" name="start" defaultMonth={december} onValueChange={change} />
    </form>,
  )
  const trigger = screen.getByRole("button", { name: /Start date/ })
  await user.click(trigger)
  await user.click(await screen.findByRole("button", { name: /December 8, 2026/ }))
  expect(change).toHaveBeenCalledExactlyOnceWith(new Date(2026, 11, 8))
  expect(new FormData(screen.getByTestId<HTMLFormElement>("form")).get("start")).toBe("2026-12-08")
  expect(trigger).toHaveFocus()
})

it("changes a native local time with step and limits", () => {
  const change = vi.fn()
  render(
    <TimePicker
      label="Starts at"
      name="starts"
      min="09:00"
      max="18:00"
      step={900}
      onValueChange={change}
    />,
  )
  const time = screen.getByLabelText("Starts at")
  fireEvent.change(time, { target: { value: "10:30" } })
  expect(time).toHaveValue("10:30")
  expect(time).toHaveAttribute("step", "900")
  expect(change).toHaveBeenCalledExactlyOnceWith("10:30")
})

it("filters known IANA time zones and commits the identifier", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <TimeZonePicker
      label="Time zone"
      zones={["America/New_York", "Europe/Paris"]}
      onValueChange={change}
    />,
  )
  await user.type(screen.getByRole("combobox", { name: "Time zone" }), "paris")
  await user.click(await screen.findByRole("option", { name: "Europe/Paris" }))
  expect(change).toHaveBeenCalledExactlyOnceWith("Europe/Paris")
})

it("does not reopen the date popup when the picker is re-enabled", async () => {
  const user = userEvent.setup()
  const props = { label: "Start date", defaultMonth: december, onValueChange: vi.fn() }
  const { rerender } = render(<DatePicker {...props} />)
  await user.click(screen.getByRole("button", { name: /Start date/ }))
  expect(await screen.findByRole("grid")).toBeVisible()
  rerender(<DatePicker {...props} isDisabled />)
  expect(screen.queryByRole("grid")).toBeNull()
  rerender(<DatePicker {...props} />)
  expect(screen.queryByRole("grid")).toBeNull()
  expect(props.onValueChange).not.toHaveBeenCalled()
})
