import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { DropdownMenu } from "../src/overlays/anchored"
import { OverflowList } from "../src/controls/OverflowList"

const items = [
  { id: "edit", label: "Edit" },
  { id: "share", label: "Share" },
]

function press(button: HTMLElement) {
  button.focus()
  fireEvent.pointerDown(button, { pointerType: "mouse", button: 0 })
  fireEvent.mouseDown(button, { button: 0 })
  fireEvent.pointerUp(button, { pointerType: "mouse", button: 0 })
  fireEvent.mouseUp(button, { button: 0 })
  fireEvent.click(button, { detail: 1 })
}

function nextFrame() {
  act(() => vi.advanceTimersToNextFrame())
}

afterEach(() => {
  vi.useRealTimers()
})

it("cancels only the pointer opening dismissed before mount and allows the next press", () => {
  vi.useFakeTimers()
  const changed = vi.fn()
  render(
    <>
      <DropdownMenu items={items} trigger={<button>Options</button>} onOpenChange={changed} />
      <DropdownMenu items={items} trigger={<button>Neighbor</button>} />
    </>,
  )
  const trigger = screen.getByRole("button", { name: "Options" })
  const neighbor = screen.getByRole("button", { name: "Neighbor" })
  press(trigger)
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  fireEvent.keyDown(trigger, { key: "Escape" })
  nextFrame()
  expect(changed).not.toHaveBeenCalled()
  expect(screen.queryByRole("menu")).toBeNull()
  expect(trigger).toHaveFocus()
  press(neighbor)
  nextFrame()
  expect(neighbor).toHaveAttribute("aria-expanded", "true")
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  fireEvent.keyDown(neighbor, { key: "Escape" })
  nextFrame()
  press(trigger)
  nextFrame()
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
  expect(trigger).toHaveAttribute("aria-expanded", "true")
})

it("does not send the cancelled request to a controlled host or swallow a new keyboard request", () => {
  vi.useFakeTimers()
  const changed = vi.fn()
  render(
    <DropdownMenu open={false} items={items} trigger={<button>Options</button>} onOpenChange={changed} />,
  )
  const trigger = screen.getByRole("button", { name: "Options" })
  press(trigger)
  fireEvent.keyDown(trigger, { key: "Escape" })
  nextFrame()
  expect(changed).not.toHaveBeenCalled()
  fireEvent.keyDown(trigger, { key: "ArrowDown" })
  nextFrame()
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
  expect(trigger).toHaveAttribute("aria-expanded", "false")
})

it("keeps the focused overflow trigger closed when Escape wins before the first frame", () => {
  vi.useFakeTimers()
  const rect = HTMLElement.prototype.getBoundingClientRect
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("limo-overflow-probes")) return new DOMRect(0, 0, 80, 36)
    if (this.parentElement?.classList.contains("limo-overflow-probes")) return new DOMRect(0, 0, 100, 36)
    return rect.call(this)
  })
  render(<OverflowList items={items} aria-label="Actions" onSelect={vi.fn()} />)
  const trigger = screen.getByRole("button", { name: "More actions (+2)" })
  press(trigger)
  fireEvent.keyDown(trigger, { key: "Escape" })
  nextFrame()
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  expect(trigger).toHaveFocus()
  expect(screen.queryByRole("menu")).toBeNull()
  press(trigger)
  nextFrame()
  expect(screen.getAllByRole("menuitem")).toHaveLength(2)
})

it("cancels a held mouse press through release without cancelling virtual activation", () => {
  vi.useFakeTimers()
  const changed = vi.fn()
  render(
    <DropdownMenu open={false} items={items} trigger={<button>Options</button>} onOpenChange={changed} />,
  )
  const trigger = screen.getByRole("button", { name: "Options" })
  trigger.focus()
  fireEvent.pointerDown(trigger, { pointerType: "mouse", button: 0, pressure: 0.5, buttons: 1 })
  fireEvent.mouseDown(trigger, { button: 0, buttons: 1 })
  fireEvent.keyDown(trigger, { key: "Escape" })
  fireEvent.pointerUp(trigger, { pointerType: "mouse", button: 0 })
  fireEvent.mouseUp(trigger, { button: 0 })
  fireEvent.click(trigger, { detail: 1 })
  nextFrame()
  expect(changed).not.toHaveBeenCalled()
  fireEvent.click(trigger, { detail: 0 })
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
  press(trigger)
  nextFrame()
  expect(changed).toHaveBeenCalledTimes(2)
})
