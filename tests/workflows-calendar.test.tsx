import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Calendar } from "../src/workflows/index.js"

const button = (name: RegExp) => screen.getByRole("button", { name })

describe("Calendar", () => {
  const start = new Date(2026, 2, 11)
  const day = (d: number) => within(screen.getByRole("grid")).getByText(String(d), { selector: "button" })
  it("supports arrow navigation, selection, disabled days and month navigation", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<Calendar defaultValue={start} onValueChange={change} disabled={{ before: start }} />)
    expect(day(10)).toBeDisabled()
    expect(day(11)).toHaveAccessibleName(/March 11, 2026, selected/)
    day(11).focus()
    await user.keyboard("{ArrowRight}{Enter}")
    expect(change).toHaveBeenCalledWith(new Date(2026, 2, 12))
    expect(day(12).closest("td")).toHaveAttribute("aria-selected", "true")
    await user.click(button(/next month/i))
    expect(screen.getByText("April 2026")).toBeInTheDocument()
    await user.click(button(/previous month/i))
    expect(screen.getByText("March 2026")).toBeInTheDocument()
  })
  it("supports a controlled empty value and a caller-provided initial month", async () => {
    render(<Calendar value={null} defaultMonth={start} />)
    await userEvent.click(day(17))
    expect(day(17).closest("td")).not.toHaveAttribute("aria-selected", "true")
  })
  it("lets the parent control the selected date", async () => {
    const change = vi.fn()
    render(<Calendar value={start} onValueChange={change} />)
    await userEvent.click(day(13))
    expect(change).toHaveBeenCalledWith(new Date(2026, 2, 13))
    expect(day(11).closest("td")).toHaveAttribute("aria-selected", "true")
  })
})
