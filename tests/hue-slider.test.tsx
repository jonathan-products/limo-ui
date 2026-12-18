import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { HueSlider } from "../src/foundations/HueSlider.js"

const hue = () => screen.getByRole<HTMLInputElement>("slider", { name: "Hue" })

describe("HueSlider", () => {
  it("labels the native range and exposes the same exact value visually and accessibly", () => {
    const onValueChange = vi.fn()
    render(<HueSlider label="Hue" defaultValue={202.4} onValueChange={onValueChange} />)

    const slider = hue()
    expect(slider).toHaveValue("202")
    expect(slider).toHaveAttribute("min", "0")
    expect(slider).toHaveAttribute("max", "360")
    expect(slider).toHaveAttribute("step", "1")
    expect(slider).toHaveAttribute("aria-valuetext", "202°")
    expect(screen.getByText("202°")).toBeVisible()

    fireEvent.input(slider, { target: { value: "250" } })
    expect(hue()).toBe(slider)
    expect(slider).toHaveValue("250")
    expect(slider).toHaveAttribute("aria-valuetext", "250°")
    expect(screen.getByText("250°")).toBeVisible()
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(250)
  })

  it("keeps a controlled hue until the owner accepts the change and clamps external values", () => {
    const onValueChange = vi.fn()
    const { rerender } = render(<HueSlider label="Hue" value={-15} onValueChange={onValueChange} />)

    expect(hue()).toHaveValue("0")
    fireEvent.change(hue(), { target: { value: "60" } })
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(60)
    expect(hue()).toHaveValue("0")
    expect(screen.getByText("0°")).toBeVisible()

    rerender(<HueSlider label="Hue" value={560} onValueChange={onValueChange} />)
    expect(hue()).toHaveValue("360")
    expect(screen.getByText("360°")).toBeVisible()

    rerender(<HueSlider label="Hue" value={Number.NaN} onValueChange={onValueChange} />)
    expect(hue()).toHaveValue("0")
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  it("submits a named hue and restores the latest default after an accepted form reset", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const example = (initial: number) => (
      <>
        <form id="palette" aria-label="Palette">
          <button type="reset">Reset palette</button>
        </form>
        <HueSlider
          label="Hue"
          name="hue"
          form="palette"
          defaultValue={initial}
          onValueChange={onValueChange}
        />
      </>
    )
    const { rerender } = render(example(120))
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Palette" })

    fireEvent.input(hue(), { target: { value: "290" } })
    expect(new FormData(form).get("hue")).toBe("290")

    rerender(example(40))
    const cancel = (event: Event) => event.preventDefault()
    document.addEventListener("reset", cancel, { once: true })
    await user.click(screen.getByRole("button", { name: "Reset palette" }))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(new FormData(form).get("hue")).toBe("290")
    expect(screen.getByText("290°")).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Reset palette" }))
    await waitFor(() => expect(hue()).toHaveValue("40"))
    expect(new FormData(form).get("hue")).toBe("40")
    expect(screen.getByText("40°")).toBeVisible()
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(290)
  })

  it("announces an immediate re-edit to the previous hue without a stale reset", async () => {
    const onValueChange = vi.fn()
    render(
      <form aria-label="Palette">
        <HueSlider label="Hue" name="hue" defaultValue={120} onValueChange={onValueChange} />
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Palette" })
    const slider = hue()

    fireEvent.input(slider, { target: { value: "290" } })
    expect(slider).toHaveAttribute("aria-valuetext", "290°")
    act(() => {
      form.reset()
      expect(new FormData(form).get("hue")).toBe("120")
      fireEvent.input(slider, { target: { value: "290" } })
    })

    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(new FormData(form).get("hue")).toBe("290")
    expect(slider).toHaveAttribute("aria-valuetext", "290°")
    expect(screen.getByText("290°")).toBeVisible()
    expect(onValueChange.mock.calls).toEqual([[290], [290]])
  })

  it("preserves the controlled form value on reset and excludes disabled hue inputs", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const example = (disabled: boolean) => (
      <form aria-label="Palette">
        <HueSlider
          label="Hue"
          name="hue"
          value={280}
          defaultValue={100}
          onValueChange={onValueChange}
          disabled={disabled}
        />
        <button type="reset">Reset palette</button>
      </form>
    )
    const { rerender } = render(example(false))
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Palette" })

    await user.click(screen.getByRole("button", { name: "Reset palette" }))
    expect(new FormData(form).get("hue")).toBe("280")
    expect(hue()).toHaveValue("280")

    rerender(example(true))
    expect(hue()).toBeDisabled()
    expect(new FormData(form).has("hue")).toBe(false)
    await user.tab()
    expect(hue()).not.toHaveFocus()
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
