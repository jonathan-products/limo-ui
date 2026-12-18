import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { DateTimeField } from "@limo-ui/react"

const initial = "2028-02-29T09:00"
const later = "2028-02-29T14:30"
const field = () => screen.getByLabelText<HTMLInputElement>("Handoff time")
const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Handoff" })

describe("DateTimeField", () => {
  it("submits a single wall-time string without converting a daylight-saving gap", async () => {
    const localGap = "2028-03-12T02:30"
    const ref = createRef<HTMLInputElement>()
    const change = vi.fn()
    const user = userEvent.setup()
    render(
      <form aria-label="Handoff">
        <DateTimeField
          ref={ref}
          label="Handoff time"
          description="Use the warehouse’s local time."
          name="handoff"
          defaultValue={localGap}
          onValueChange={change}
        />
      </form>,
    )
    const input = field()
    expect(ref.current).toBe(input)
    expect(input).toHaveAttribute("type", "datetime-local")
    expect(input).toHaveAccessibleDescription("Use the warehouse’s local time.")
    expect(input).toBeValid()
    expect([...new FormData(form())]).toEqual([["handoff", localGap]])
    await user.tab()
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: later } })
    expect(change).toHaveBeenCalledExactlyOnceWith(later)
    expect(new FormData(form()).get("handoff")).toBe(later)
  })

  it("enforces time bounds within the same day and native step alignment", () => {
    render(<DateTimeField label="Handoff time" min={initial} max="2028-02-29T17:00" step={900} required />)
    const input = field()
    expect(input).toBeRequired()
    expect(input.validity.valueMissing).toBe(true)
    fireEvent.change(input, { target: { value: "2028-02-29T08:45" } })
    expect(input.validity.rangeUnderflow).toBe(true)
    fireEvent.change(input, { target: { value: "2028-02-29T17:15" } })
    expect(input.validity.rangeOverflow).toBe(true)
    fireEvent.change(input, { target: { value: "2028-02-29T09:05" } })
    expect(input.validity.stepMismatch).toBe(true)
    fireEvent.change(input, { target: { value: later } })
    expect(input).toBeValid()
    fireEvent.change(input, { target: { value: later + "Z" } })
    expect(input).toHaveValue("")
    expect(input.validity.valueMissing).toBe(true)
  })

  it("keeps invalid feedback on a canceled reset and clears it on an uncanceled reset", async () => {
    const invalid = vi.fn()
    const change = vi.fn()
    let cancel = true
    const user = userEvent.setup()
    render(
      <>
        <form
          aria-label="Handoff"
          id="handoff-form"
          onReset={(event) => {
            if (cancel) event.preventDefault()
          }}
        >
          <button type="reset">Restore schedule</button>
        </form>
        <DateTimeField
          label="Handoff time"
          name="handoff"
          form="handoff-form"
          max={later}
          defaultValue={initial}
          onInvalid={invalid}
          onValueChange={change}
        />
      </>,
    )
    const input = field()
    const outOfRange = "2028-02-29T15:00"
    fireEvent.change(input, { target: { value: outOfRange } })
    await act(async () => {
      expect(form().checkValidity()).toBe(false)
    })
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(invalid).toHaveBeenCalledOnce()

    const reset = screen.getByRole("button", { name: "Restore schedule" })
    await user.click(reset)
    expect(input).toHaveValue(outOfRange)
    expect(input).toHaveAttribute("aria-invalid", "true")

    cancel = false
    await user.click(reset)
    await waitFor(() => expect(input).not.toHaveAttribute("aria-invalid", "true"))
    expect(field()).toBe(input)
    expect(input).toHaveValue(initial)
    expect(new FormData(form()).get("handoff")).toBe(initial)
    expect(change).toHaveBeenCalledExactlyOnceWith(outOfRange)
  })

  it("leaves a controlled value with its owner across edits and reset", () => {
    const change = vi.fn()
    const view = (value: string) => (
      <form aria-label="Handoff">
        <DateTimeField label="Handoff time" name="handoff" value={value} onValueChange={change} />
      </form>
    )
    const { rerender } = render(view(initial))
    fireEvent.change(field(), { target: { value: later } })
    expect(change).toHaveBeenCalledExactlyOnceWith(later)
    expect(field()).toHaveValue(initial)
    rerender(view(later))
    form().reset()
    expect(new FormData(form()).get("handoff")).toBe(later)
    rerender(view(""))
    expect(field()).toHaveValue("")
    expect(change).toHaveBeenCalledOnce()
  })

  it("preserves an explicit error across reset and honors disabled and read-only form semantics", () => {
    const error = "The receiving desk is closed at that time."
    render(
      <form aria-label="Handoff">
        <DateTimeField label="Handoff time" error={error} name="handoff" defaultValue={initial} readOnly />
        <DateTimeField label="Return time" name="return" defaultValue={later} disabled />
      </form>,
    )
    const input = field()
    expect(input).toHaveAttribute("readonly")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAccessibleDescription(error)
    expect(screen.getByLabelText("Return time")).toBeDisabled()
    form().reset()
    expect(input).toHaveAccessibleDescription(error)
    expect([...new FormData(form())]).toEqual([["handoff", initial]])
  })
})
