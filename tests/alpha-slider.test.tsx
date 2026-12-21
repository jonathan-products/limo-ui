import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AlphaSlider } from "../src/foundations/AlphaSlider.js"

const alpha = () => screen.getByRole<HTMLInputElement>("slider", { name: "Opacity" })
const trackColor = () => alpha().style.getPropertyValue("--limo-alpha-slider-color")

describe("AlphaSlider", () => {
  it("keeps the labeled percentage synchronized with the native value and the visible readout", () => {
    const onValueChange = vi.fn()
    render(<AlphaSlider label="Opacity" color="#aBc" defaultValue={26.6} onValueChange={onValueChange} />)
    const slider = alpha()
    expect(slider).toHaveAttribute("aria-valuetext", "27%")
    expect(slider).toHaveValue("27")
    expect(trackColor()).toBe("#aabbcc")
    expect(slider).toHaveAttribute("min", "0")
    expect(slider).toHaveAttribute("max", "100")
    expect(slider).toHaveAttribute("step", "1")
    expect(screen.getByText("27%")).toBeVisible()

    fireEvent.input(slider, { target: { value: "0" } })
    expect(alpha()).toBe(slider)
    expect(slider).toHaveAttribute("aria-valuetext", "0%")
    expect(screen.getByText("0%")).toBeVisible()
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(0)
  })

  it("normalizes external values and rejects unsupported colors", () => {
    const onValueChange = vi.fn()
    const { rerender } = render(
      <AlphaSlider label="Opacity" color="red" value={-20} onValueChange={onValueChange} />,
    )
    const fallback = trackColor()
    expect(fallback).toMatch(/^#[\da-f]{6}$/)
    expect(alpha()).toHaveValue("0")

    fireEvent.change(alpha(), { target: { value: "41" } })
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(41)
    expect(alpha()).toHaveValue("0")

    rerender(<AlphaSlider label="Opacity" color="#F09080" value={150} onValueChange={onValueChange} />)
    expect(trackColor()).toBe("#f09080")
    expect(alpha()).toHaveValue("100")
    expect(alpha()).toHaveAttribute("aria-valuetext", "100%")

    rerender(
      <AlphaSlider label="Opacity" color="#abc8" value={Number.NaN} onValueChange={onValueChange} />,
    )
    expect(trackColor()).toBe(fallback)
    expect(alpha()).toHaveValue("100")
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  it("sets native FormData synchronously on reset without losing an immediate native edit", async () => {
    const onValueChange = vi.fn()
    render(
      <>
        <form id="overlay-settings" aria-label="Overlay settings" />
        <AlphaSlider
          label="Opacity"
          name="opacity"
          form="overlay-settings"
          defaultValue={60}
          onValueChange={onValueChange}
        />
      </>,
    )
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Overlay settings" })
    fireEvent.input(alpha(), { target: { value: "80" } })

    act(() => {
      form.reset()
      expect(new FormData(form).get("opacity")).toBe("60")
      fireEvent.input(alpha(), { target: { value: "80" } })
    })
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(new FormData(form).get("opacity")).toBe("80")
    expect(alpha()).toHaveAttribute("aria-valuetext", "80%")

    act(() => form.reset())
    await waitFor(() => expect(alpha()).toHaveAttribute("aria-valuetext", "60%"))
    expect(onValueChange.mock.calls).toEqual([[80], [80]])
  })

  it("keeps the readout synchronized when the associated form node is replaced", async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    const view = (formKey: string) => (
      <>
        <form key={formKey} id="overlay-settings" aria-label="Overlay settings">
          <button type="reset">Reset opacity</button>
        </form>
        <AlphaSlider
          label="Opacity"
          name="opacity"
          form="overlay-settings"
          defaultValue={60}
          onValueChange={onValueChange}
        />
      </>
    )
    const { rerender } = render(view("original"))
    const slider = alpha()
    const originalForm = slider.form
    fireEvent.input(slider, { target: { value: "100" } })

    rerender(view("replacement"))
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Overlay settings" })
    expect(alpha()).toBe(slider)
    expect(form).not.toBe(originalForm)
    expect(slider.form).toBe(form)
    await user.click(screen.getByRole("button", { name: "Reset opacity" }))

    expect(new FormData(form).get("opacity")).toBe("60")
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "60%"))
    expect(screen.getByText("60%")).toBeVisible()
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(100)
  })

  it("skips disabled controls in form data and in keyboard navigation", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <form aria-label="Overlay settings">
        <AlphaSlider label="Opacity" name="opacity" defaultValue={70} disabled onValueChange={onValueChange} />
        <button type="submit">Submit</button>
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Overlay settings" })
    expect(alpha()).toBeDisabled()
    expect(new FormData(form).has("opacity")).toBe(false)
    await user.tab()
    expect(screen.getByRole("button", { name: "Submit" })).toHaveFocus()
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
