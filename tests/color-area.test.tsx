import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { ColorArea } from "@limo-ui/react"

const saturation = () => screen.getByRole("slider", { name: "Saturation" })
const brightness = () => screen.getByRole("slider", { name: "Brightness" })

function preparePlane(container: HTMLElement) {
  const plane = container.querySelector<HTMLDivElement>(".limo-color-area-plane")!
  vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(new DOMRect(30, 60, 200, 100))
  return plane
}

describe("ColorArea", () => {
  it("gives each channel its own label and updates the preview using immutable percentage values", () => {
    const change = vi.fn()
    const initial = Object.freeze({ saturation: 50, brightness: 50 })
    render(<ColorArea label="Cover color" hue={180} defaultValue={initial} onValueChange={change} />)

    expect(screen.getByRole("group", { name: "Cover color" })).toBeVisible()
    expect(saturation()).toHaveValue("50")
    expect(saturation()).toHaveAttribute("min", "0")
    expect(saturation()).toHaveAttribute("max", "100")
    expect(saturation()).toHaveAttribute("aria-valuetext", "50%")
    expect(brightness()).toHaveValue("50")
    expect(brightness()).toHaveAttribute("aria-valuetext", "50%")
    expect(screen.getByText("#408080")).toBeVisible()

    fireEvent.change(saturation(), { target: { value: "100" } })
    fireEvent.change(brightness(), { target: { value: "75" } })
    expect(change.mock.calls).toEqual([
      [{ saturation: 100, brightness: 50 }],
      [{ saturation: 100, brightness: 75 }],
    ])
    expect(screen.getByText("#00bfbf")).toBeVisible()
    expect(initial).toEqual({ saturation: 50, brightness: 50 })
  })

  it("uses the controlled value until the host accepts a channel change", () => {
    const onValueChange = vi.fn()
    const props = { label: "Cover color", hue: 120, onValueChange }
    const { rerender } = render(<ColorArea {...props} value={{ saturation: 0, brightness: 100 }} />)

    fireEvent.change(saturation(), { target: { value: "100" } })
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ saturation: 100, brightness: 100 })
    expect(saturation()).toHaveValue("0")
    expect(screen.getByText("#ffffff")).toBeVisible()

    rerender(<ColorArea {...props} value={{ saturation: 100, brightness: 100 }} />)
    expect(saturation()).toHaveValue("100")
    expect(screen.getByText("#00ff00")).toBeVisible()
  })

  it("clamps and rounds inputs, safely handles nonfinite channels, and supports translated axis labels", () => {
    const props = { label: "Cover color", saturationLabel: "Sättigung", brightnessLabel: "Helligkeit" }
    const { rerender } = render(
      <ColorArea {...props} hue={-30} value={{ saturation: 140, brightness: 99.6 }} />,
    )

    expect(screen.getByRole("slider", { name: "Sättigung" })).toHaveValue("100")
    expect(screen.getByRole("slider", { name: "Helligkeit" })).toHaveValue("100")
    expect(screen.getByText("#ff0000")).toBeVisible()

    rerender(<ColorArea {...props} hue={Infinity} value={{ saturation: Infinity, brightness: NaN }} />)
    expect(screen.getByRole("slider", { name: "Sättigung" })).toHaveValue("0")
    expect(screen.getByRole("slider", { name: "Helligkeit" })).toHaveValue("0")
    expect(screen.getByText("#000000")).toBeVisible()
  })

  it("updates both axes during the matching pointer gesture and stops on release or cancel", () => {
    const change = vi.fn()
    const { container } = render(<ColorArea label="Cover color" hue={215} onValueChange={change} />)
    const plane = preparePlane(container)
    const down = { pointerId: 7, button: 0, isPrimary: true, clientX: 130, clientY: 85 }
    fireEvent.pointerDown(plane, { ...down, button: 2 })
    fireEvent.pointerMove(plane, { ...down, clientX: 145 })
    expect(change).not.toHaveBeenCalled()

    fireEvent.pointerDown(plane, down)
    fireEvent.pointerMove(plane, down)
    fireEvent.pointerMove(plane, { ...down, pointerId: 8, clientX: 185 })
    fireEvent.pointerMove(plane, { ...down, clientX: 280, clientY: 180 })
    fireEvent.pointerCancel(plane, { pointerId: 7 })
    fireEvent.pointerMove(plane, down)
    expect(change.mock.calls).toEqual([
      [{ saturation: 50, brightness: 75 }],
      [{ saturation: 100, brightness: 0 }],
    ])

    fireEvent.pointerDown(plane, { ...down, pointerId: 8, clientX: 0, clientY: 0 })
    fireEvent.pointerUp(plane, { pointerId: 8 })
    fireEvent.pointerMove(plane, { ...down, pointerId: 8 })
    expect(change).toHaveBeenLastCalledWith({ saturation: 0, brightness: 100 })
    expect(change).toHaveBeenCalledTimes(3)
    expect(saturation()).toHaveValue("0")
    expect(brightness()).toHaveValue("100")
  })

  it("ignores pointer changes when disabled and after the capture is lost", () => {
    const change = vi.fn()
    const props = { label: "Cover color", hue: 215, onValueChange: change }
    const { container, rerender } = render(<ColorArea {...props} disabled />)
    const plane = preparePlane(container)
    expect(saturation()).toBeDisabled()
    expect(brightness()).toBeDisabled()
    const down = { pointerId: 7, button: 0, isPrimary: true, clientX: 50, clientY: 80 }
    fireEvent.pointerDown(plane, down)
    expect(change).not.toHaveBeenCalled()

    rerender(<ColorArea {...props} />)
    fireEvent.pointerDown(plane, down)
    fireEvent.lostPointerCapture(plane, { pointerId: 7 })
    fireEvent.pointerMove(plane, { ...down, clientX: 220 })
    expect(change).toHaveBeenCalledExactlyOnceWith({ saturation: 10, brightness: 80 })
  })
})
