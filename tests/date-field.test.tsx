import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { DateField } from "@limo-ui/react"

const field = () => screen.getByLabelText<HTMLInputElement>("Dispatch date")
const initial = "2028-02-29"
const later = "2028-03-10"

describe("DateField", () => {
  it("labels a native date input, describes it and submits the date string", async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLInputElement>()
    const change = vi.fn()
    render(
      <form aria-label="Dispatch">
        <DateField
          ref={ref}
          label="Dispatch date"
          description="Choose a date during the dispatch window."
          name="date"
          defaultValue={initial}
          onValueChange={change}
          required
        />
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form")
    const input = field()
    expect(ref.current).toBe(input)
    expect(input).toHaveAttribute("type", "date")
    expect(input).toHaveAccessibleDescription("Choose a date during the dispatch window.")
    expect(input).toBeRequired()
    expect(new FormData(form).get("date")).toBe(initial)
    await user.tab()
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: later } })
    expect(change).toHaveBeenCalledExactlyOnceWith(later)
    expect(new FormData(form).get("date")).toBe(later)
  })

  it("uses native validity for empty, impossible and out-of-range dates", () => {
    render(<DateField label="Dispatch date" defaultValue="2027-02-29" min={initial} max={later} required />)
    const input = field()
    expect(input.value).toBe("")
    expect(input.validity.valueMissing).toBe(true)
    fireEvent.change(input, { target: { value: "2028-02-28" } })
    expect(input.validity.rangeUnderflow).toBe(true)
    fireEvent.change(input, { target: { value: "2028-03-11" } })
    expect(input.validity.rangeOverflow).toBe(true)
    for (const boundary of [initial, later]) {
      fireEvent.change(input, { target: { value: boundary } })
      expect(input.validity.valid).toBe(true)
    }
    fireEvent.change(input, { target: { value: later + "T23:59:00Z" } })
    expect(input.value).toBe("")
    expect(input.validity.valueMissing).toBe(true)
  })

  it("links a supplied field error to the input", () => {
    render(<DateField label="Dispatch date" error="A carrier is unavailable on this date." />)
    expect(field()).toHaveAttribute("aria-invalid", "true")
    expect(field()).toHaveAccessibleDescription("A carrier is unavailable on this date.")
  })

  it.each([false, true])("restores the native default unless reset is canceled (%s)", async (cancel) => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <>
        <form
          aria-label="Dispatch"
          id="dispatch"
          onReset={(event) => {
            if (cancel) event.preventDefault()
          }}
        >
          <button type="reset">Reset date</button>
        </form>
        <DateField
          label="Dispatch date"
          name="date"
          form="dispatch"
          defaultValue={initial}
          onValueChange={change}
        />
      </>,
    )
    const form = screen.getByRole<HTMLFormElement>("form")
    fireEvent.change(field(), { target: { value: later } })
    await user.click(screen.getByRole("button", { name: "Reset date" }))
    expect(field()).toHaveValue(cancel ? later : initial)
    expect(new FormData(form).get("date")).toBe(cancel ? later : initial)
    expect(change).toHaveBeenCalledExactlyOnceWith(later)
  })

  it("retains the owner's controlled value through rejected edits and native reset", () => {
    const change = vi.fn()
    const view = (value: string) => (
      <form aria-label="Dispatch">
        <DateField label="Dispatch date" name="date" value={value} onValueChange={change} />
      </form>
    )
    const { rerender } = render(view(initial))
    fireEvent.change(field(), { target: { value: later } })
    expect(change).toHaveBeenCalledExactlyOnceWith(later)
    expect(field()).toHaveValue(initial)
    rerender(view(later))
    screen.getByRole<HTMLFormElement>("form").reset()
    expect(field()).toHaveValue(later)
    rerender(view(""))
    expect(field()).toHaveValue("")
    expect(change).toHaveBeenCalledTimes(1)
  })

  it("includes a read-only date and omits a disabled date from the form", () => {
    render(
      <form aria-label="Dispatch">
        <DateField label="Dispatch date" name="date" defaultValue={initial} readOnly />
        <DateField label="Return date" name="return" defaultValue={later} disabled />
      </form>,
    )
    expect(field()).toHaveAttribute("readonly")
    expect(screen.getByLabelText("Return date")).toBeDisabled()
    const form = screen.getByRole<HTMLFormElement>("form")
    expect([...new FormData(form)]).toEqual([["date", initial]])
  })
})
