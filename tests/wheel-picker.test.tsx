import { createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { WheelPicker } from "@limo-ui/react"

const options = [
  { value: "daily", label: "Daily" },
  { value: "business", label: "Business days", disabled: true },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
]

function selected() {
  return screen.getByRole("option", { selected: true })
}

function wheel(element: HTMLElement, deltaY: number, flags = {}, timeStamp?: number) {
  const event = createEvent.wheel(element, { deltaY, cancelable: true, ...flags })
  if (timeStamp !== undefined) Object.defineProperty(event, "timeStamp", { value: timeStamp })
  fireEvent(element, event)
  return event
}

describe("WheelPicker", () => {
  it("moves with keyboard, skips disabled options, and stops at the ends", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<WheelPicker label="Review interval" options={options} onValueChange={onValueChange} />)
    const picker = screen.getByRole("listbox", { name: "Review interval" })
    expect(selected()).toHaveTextContent("Daily")
    expect(screen.getByRole("option", { name: "Business days" })).toHaveAttribute("aria-disabled", "true")
    await user.tab()
    expect(picker).toHaveFocus()
    await user.keyboard("{ArrowUp}{ArrowDown}")
    expect(selected()).toHaveTextContent("Weekly")
    expect(picker).toHaveAttribute("aria-activedescendant", selected().id)
    await user.keyboard("{End}{ArrowDown}{Home}")
    expect(onValueChange.mock.calls).toEqual([["weekly"], ["monthly"], ["daily"]])
    expect(selected()).toHaveTextContent("Daily")
  })

  it("keeps the controlled selection and supports pointer and step buttons", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const props = { label: "Review interval", options, onValueChange }
    const { rerender } = render(<WheelPicker {...props} value="weekly" />)
    await user.click(screen.getByRole("option", { name: "Daily" }))
    expect(onValueChange).toHaveBeenLastCalledWith("daily")
    expect(selected()).toHaveTextContent("Weekly")
    await user.click(screen.getByRole("option", { name: "Business days" }))
    expect(onValueChange).toHaveBeenCalledOnce()
    await user.click(screen.getByRole("button", { name: "Next Review interval" }))
    expect(onValueChange).toHaveBeenLastCalledWith("monthly")
    rerender(<WheelPicker {...props} value="monthly" />)
    expect(selected()).toHaveTextContent("Monthly")
    expect(screen.getByRole("button", { name: "Next Review interval" })).toHaveAttribute(
      "aria-disabled",
      "true",
    )
  })

  it("lets the page scroll at an edge and leaves pinch or horizontal gestures alone", () => {
    render(<WheelPicker label="Review interval" options={options} />)
    const picker = screen.getByRole("listbox")
    expect(wheel(picker, -90).defaultPrevented).toBe(false)
    expect(wheel(picker, 50, { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(wheel(picker, 50, { deltaX: 80 }).defaultPrevented).toBe(false)
    // Accessibility queries may take longer than the pause between wheel gestures.
    expect(wheel(picker, 14, {}, 100).defaultPrevented).toBe(true)
    expect(wheel(picker, 14, {}, 500).defaultPrevented).toBe(true)
    expect(selected()).toHaveTextContent("Daily")
    wheel(picker, 15, {}, 516)
    expect(selected()).toHaveTextContent("Weekly")
    wheel(picker, 1, { deltaMode: 1 })
    expect(selected()).toHaveTextContent("Monthly")
    expect(wheel(picker, 90).defaultPrevented).toBe(false)
  })

  it("selects from vertical touch movement and passes outward touch movement at a limit", () => {
    render(<WheelPicker label="Review interval" options={options} defaultValue="weekly" />)
    const picker = screen.getByRole("listbox")
    const touch = (clientY: number) => ({ identifier: 1, clientX: 0, clientY })
    fireEvent.touchStart(picker, { touches: [touch(80)] })
    const inward = createEvent.touchMove(picker, { touches: [touch(50)], cancelable: true })
    fireEvent(picker, inward)
    expect(inward.defaultPrevented).toBe(true)
    expect(selected()).toHaveTextContent("Monthly")
    const outward = createEvent.touchMove(picker, { touches: [touch(15)], cancelable: true })
    fireEvent(picker, outward)
    expect(outward.defaultPrevented).toBe(false)
  })

  it("supports typeahead and empty, invalid and disabled values", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const props = { label: "Review interval", onValueChange }
    const { rerender } = render(<WheelPicker {...props} options={options} value="unlisted" />)
    expect(screen.queryByRole("option", { selected: true })).not.toBeInTheDocument()
    await user.tab()
    await user.keyboard("we")
    expect(onValueChange).toHaveBeenLastCalledWith("weekly")

    onValueChange.mockClear()
    rerender(<WheelPicker {...props} options={options} disabled />)
    const picker = screen.getByRole("listbox")
    fireEvent.keyDown(picker, { key: "ArrowDown" })
    expect(picker).toHaveAttribute("aria-disabled", "true")
    expect(onValueChange).not.toHaveBeenCalled()
    rerender(<WheelPicker {...props} options={[]} />)
    expect(screen.queryAllByRole("option")).toHaveLength(0)
    expect(screen.getByText("No options available")).toBeVisible()
  })
})
