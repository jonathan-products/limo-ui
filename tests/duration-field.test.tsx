import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { DurationField } from "@limo-ui/react"

const field = () => screen.getByRole<HTMLInputElement>("spinbutton", { name: "Render time" })
const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Render budget" })
const equivalent = () => screen.getByLabelText("Duration equivalent")

describe("DurationField", () => {
  it("submits whole elapsed minutes and displays durations longer than a day", async () => {
    const ref = createRef<HTMLInputElement>()
    const change = vi.fn()
    const user = userEvent.setup()
    render(
      <form aria-label="Render budget">
        <DurationField
          ref={ref}
          label="Render time"
          description="Estimate the elapsed render time."
          name="minutes"
          defaultValue={1501}
          onValueChange={change}
        />
      </form>,
    )
    expect(ref.current).toBe(field())
    expect(field()).toHaveAccessibleDescription("Enter whole minutes. Estimate the elapsed render time.")
    expect(new FormData(form()).get("minutes")).toBe("1501")
    expect(equivalent()).toHaveTextContent("25 hours 1 minute")
    await user.tab()
    expect(field()).toHaveFocus()
    fireEvent.input(field(), { target: { value: "0" } })
    expect(change).toHaveBeenLastCalledWith(0)
    expect(new FormData(form()).get("minutes")).toBe("0")
    expect(equivalent()).toHaveTextContent("0 minutes")
    fireEvent.input(field(), { target: { value: "60" } })
    expect(equivalent()).toHaveTextContent("1 hour")
    fireEvent.input(field(), { target: { value: "" } })
    expect(change).toHaveBeenLastCalledWith(null)
    expect(new FormData(form()).get("minutes")).toBe("")
    expect(equivalent()).toHaveTextContent("—")
  })

  it("keeps the uncontrolled equivalent current when the host prevents the value callback", async () => {
    const changed = vi.fn()
    const user = userEvent.setup()
    render(
      <form aria-label="Render budget">
        <DurationField
          label="Render time"
          name="minutes"
          defaultValue={41}
          onInput={(event) => event.preventDefault()}
          onValueChange={changed}
        />
      </form>,
    )
    await user.clear(field())
    await user.type(field(), "65")
    expect(new FormData(form()).get("minutes")).toBe("65")
    expect(equivalent()).toHaveTextContent("1 hour 5 minutes")
    expect(changed).not.toHaveBeenCalled()
  })

  it("honors native required, range, and whole-minute step validation", () => {
    const change = vi.fn()
    render(
      <DurationField label="Render time" min={10} max={180} step={5} required onValueChange={change} />,
    )
    expect(field().validity.valueMissing).toBe(true)
    fireEvent.input(field(), { target: { value: "5" } })
    expect(field().validity.rangeUnderflow).toBe(true)
    fireEvent.input(field(), { target: { value: "185" } })
    expect(field().validity.rangeOverflow).toBe(true)
    fireEvent.input(field(), { target: { value: "11.5" } })
    expect(field().validity.stepMismatch).toBe(true)
    expect(change).toHaveBeenLastCalledWith(null)
    expect(equivalent()).toHaveTextContent("—")
    fireEvent.input(field(), { target: { value: "15" } })
    expect(field()).toBeValid()
    expect(equivalent()).toHaveTextContent("15 minutes")
  })

  it("keeps a canceled reset and synchronizes an accepted reset without a change callback", async () => {
    const change = vi.fn()
    const user = userEvent.setup()
    render(
      <>
        <form id="budget" aria-label="Render budget">
          <button type="reset">Reset</button>
        </form>
        <DurationField
          label="Render time"
          name="minutes"
          form="budget"
          defaultValue={95}
          max={180}
          onValueChange={change}
        />
      </>,
    )
    const input = field()
    fireEvent.input(input, { target: { value: "181" } })
    await act(async () => expect(form().checkValidity()).toBe(false))
    expect(input).toHaveAttribute("aria-invalid", "true")
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
    const reset = screen.getByRole("button", { name: "Reset" })
    await user.click(reset)
    expect(new FormData(form()).get("minutes")).toBe("181")
    expect(equivalent()).toHaveTextContent("3 hours 1 minute")

    form().reset()
    expect(new FormData(form()).get("minutes")).toBe("95")
    await waitFor(() => expect(equivalent()).toHaveTextContent("1 hour 35 minutes"))
    expect(input).not.toHaveAttribute("aria-invalid", "true")
    expect(field()).toBe(input)
    expect(change).toHaveBeenCalledExactlyOnceWith(181)
  })

  it("reads the current external form after its node is replaced", async () => {
    const change = vi.fn()
    const user = userEvent.setup()
    const view = (formKey: string) => (
      <>
        <form aria-label="Unrelated form">
          <button type="reset">Reset unrelated form</button>
        </form>
        <form key={formKey} id="budget" aria-label="Render budget">
          <button type="reset">Reset render budget</button>
        </form>
        <DurationField
          label="Render time"
          name="minutes"
          form="budget"
          defaultValue={95}
          onValueChange={change}
        />
      </>
    )
    const { rerender } = render(view("original"))
    const input = field()
    const originalForm = form()
    fireEvent.input(input, { target: { value: "125" } })
    expect(equivalent()).toHaveTextContent("2 hours 5 minutes")

    rerender(view("replacement"))
    expect(field()).toBe(input)
    expect(form()).not.toBe(originalForm)
    expect(input.form).toBe(form())
    const reset = screen.getByRole("button", { name: "Reset render budget" })

    const keepEditing = async (button: HTMLElement) => {
      await user.click(button)
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
      expect(new FormData(form()).get("minutes")).toBe("125")
      expect(equivalent()).toHaveTextContent("2 hours 5 minutes")
    }

    await keepEditing(screen.getByRole("button", { name: "Reset unrelated form" }))
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
    await keepEditing(reset)

    await user.click(reset)
    expect(input).toHaveValue(95)
    expect(new FormData(form()).get("minutes")).toBe("95")
    await waitFor(() => expect(equivalent()).toHaveTextContent("1 hour 35 minutes"))
    expect(change).toHaveBeenCalledExactlyOnceWith(125)
  })

  it("reports the same edited value again immediately after a native reset", async () => {
    const change = vi.fn()
    render(
      <form aria-label="Render budget">
        <DurationField label="Render time" name="minutes" defaultValue={95} onValueChange={change} />
      </form>,
    )
    fireEvent.input(field(), { target: { value: "100" } })
    form().reset()
    expect(new FormData(form()).get("minutes")).toBe("95")
    fireEvent.input(field(), { target: { value: "100" } })
    expect(change.mock.calls).toEqual([[100], [100]])
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(field()).toHaveValue(100)
    expect(equivalent()).toHaveTextContent("1 hour 40 minutes")
  })

  it("reflects a controlled value and leaves reset with its owner", () => {
    const change = vi.fn()
    const view = (value: number | null) => (
      <form aria-label="Render budget">
        <DurationField label="Render time" name="minutes" value={value} onValueChange={change} />
      </form>
    )
    const { rerender } = render(view(50))
    fireEvent.change(field(), { target: { value: "75" } })
    expect(change).toHaveBeenCalledExactlyOnceWith(75)
    expect(field()).toHaveValue(50)
    expect(equivalent()).toHaveTextContent("50 minutes")
    rerender(view(75))
    form().reset()
    expect(new FormData(form()).get("minutes")).toBe("75")
    expect(equivalent()).toHaveTextContent("1 hour 15 minutes")
    rerender(view(null))
    expect(field()).toHaveValue(null)
    expect(equivalent()).toHaveTextContent("—")
    expect(change).toHaveBeenCalledTimes(1)
  })

  it("leaves a custom error in place and respects readonly and disabled form controls", () => {
    render(
      <form aria-label="Render budget">
        <DurationField
          label="Render time"
          name="minutes"
          defaultValue={30}
          readOnly
          error="Budget locked."
        />
        <DurationField label="Queue time" name="queue" defaultValue={90} disabled />
      </form>,
    )
    expect(field()).toHaveAttribute("readonly")
    expect(field()).toHaveAttribute("aria-invalid", "true")
    expect(field()).toHaveAccessibleDescription("Enter whole minutes. Budget locked.")
    expect(screen.getByRole("spinbutton", { name: "Queue time" })).toBeDisabled()
    form().reset()
    expect(field()).toHaveAccessibleDescription("Enter whole minutes. Budget locked.")
    expect([...new FormData(form())]).toEqual([["minutes", "30"]])
  })
})
