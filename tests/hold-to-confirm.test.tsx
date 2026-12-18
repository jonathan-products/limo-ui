import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { HoldToConfirm } from "@limo-ui/react"

const bounds = DOMRect.fromRect({ x: 10, y: 10, width: 160, height: 44 })
const point = { button: 0, pointerId: 1, isPrimary: true, clientX: 30, clientY: 30 }

function mount(onConfirm = vi.fn()) {
  const view = render(
    <HoldToConfirm confirmTitle="Remove draft?" onConfirm={onConfirm}>
      Remove draft
    </HoldToConfirm>,
  )
  const button = screen.getByRole("button", { name: "Remove draft" })
  vi.spyOn(button, "getBoundingClientRect").mockReturnValue(bounds)
  return { ...view, button, onConfirm }
}

function timer() {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] })
}

function advance(time: number) {
  act(() => vi.advanceTimersByTime(time))
}

function pointer(
  button: HTMLElement,
  type: "pointerDown" | "pointerUp",
  data = point,
  timeStamp = performance.now() + 1,
) {
  const event = createEvent[type](button, data)
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  fireEvent(button, event)
}

afterEach(() => vi.useRealTimers())

describe("HoldToConfirm", () => {
  it("shows progress and confirms once on deliberate release", () => {
    timer()
    const { button, onConfirm } = mount()
    pointer(button, "pointerDown")
    expect(button).toHaveAttribute("data-hold", "holding")
    advance(900)
    expect(button).toHaveAttribute("data-hold", "ready")
    expect(onConfirm).not.toHaveBeenCalled()
    pointer(button, "pointerUp")
    fireEvent.click(button, { detail: 1 })
    fireEvent.pointerUp(button, point)
    expect(button).toHaveAttribute("data-hold", "idle")
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("ignores a short press whose release is dispatched after a busy main thread", () => {
    timer()
    const { button, onConfirm } = mount()
    pointer(button, "pointerDown")
    advance(900)
    pointer(button, "pointerUp", point, 201)
    expect(button).toHaveAttribute("data-hold", "idle")
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("resets after early release, leaving bounds, pointer cancel and lost capture", () => {
    timer()
    const { button, onConfirm } = mount()
    const cancels = [
      () => fireEvent.pointerUp(button, point),
      () => fireEvent.pointerMove(button, { ...point, clientY: 60 }),
      () => fireEvent.pointerCancel(button, point),
      () => fireEvent.lostPointerCapture(button, point),
    ]
    for (const cancel of cancels) {
      fireEvent.pointerDown(button, point)
      advance(300)
      cancel()
      advance(900)
      expect(button).toHaveAttribute("data-hold", "idle")
      fireEvent.pointerUp(button, point)
    }
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("tracks one primary pointer and ignores secondary gestures", () => {
    timer()
    const { button, onConfirm } = mount()
    const second = { ...point, pointerId: 2, isPrimary: false }
    fireEvent.pointerDown(button, second)
    expect(button).toHaveAttribute("data-hold", "idle")
    pointer(button, "pointerDown")
    fireEvent.pointerDown(button, second)
    advance(900)
    fireEvent.pointerUp(button, second)
    expect(button).toHaveAttribute("data-hold", "ready")
    expect(onConfirm).not.toHaveBeenCalled()
    pointer(button, "pointerUp")
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it("allows cancellation after the hold has reached its threshold", () => {
    timer()
    const { button, onConfirm } = mount()
    pointer(button, "pointerDown")
    advance(900)
    expect(button).toHaveAttribute("data-hold", "ready")
    pointer(button, "pointerUp", { ...point, clientX: 300 })
    expect(button).toHaveAttribute("data-hold", "idle")
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("cancels an in-flight hold when disabled or unmounted", () => {
    timer()
    const { button, onConfirm, rerender, unmount } = mount()
    const control = (disabled: boolean) => (
      <HoldToConfirm confirmTitle="Remove draft?" onConfirm={onConfirm} disabled={disabled}>
        Remove draft
      </HoldToConfirm>
    )
    fireEvent.pointerDown(button, point)
    rerender(control(true))
    advance(900)
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("data-hold", "idle")
    rerender(control(false))
    fireEvent.pointerUp(button, point)
    fireEvent.pointerDown(button, point)
    unmount()
    advance(900)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("opens an explicit confirmation for keyboard and assistive clicks", async () => {
    const user = userEvent.setup()
    const { button, onConfirm } = mount()
    await user.tab()
    expect(button).toHaveFocus()
    await user.keyboard("{Enter}")
    const dialog = screen.getByRole("dialog", { name: "Remove draft?" })
    const cancel = within(dialog).getByRole("button", { name: "Cancel" })
    await waitFor(() => expect(cancel).toHaveFocus())
    await user.keyboard("{Escape}")
    expect(dialog).not.toBeInTheDocument()
    await waitFor(() => expect(button).toHaveFocus())
    expect(onConfirm).not.toHaveBeenCalled()
    fireEvent.click(button, { detail: 0 })
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^Confirm$/ }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
