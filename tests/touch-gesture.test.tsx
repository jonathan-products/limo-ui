import { useRef } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { PullToRefresh, SwipeActions, useTouchGesture, type TouchGesture } from "../src"

const point = (x: number, y: number, id = 1) => ({ identifier: id, clientX: x, clientY: y })
function swipeSetup() {
  const select = vi.fn()
  render(
    <SwipeActions label="Draft" actions={[{ id: "pin", label: "Pin", onSelect: select }]}>
      Draft title
    </SwipeActions>,
  )
  return {
    group: screen.getByRole("group"),
    trigger: screen.getByRole("button", { name: "Actions" }),
    row: screen.getByText("Draft title"),
    select,
  }
}

it("aborts a swipe with Escape before release and restores the launcher", () => {
  const { trigger, row, group, select } = swipeSetup()
  fireEvent.touchStart(row, { touches: [point(120, 10)] })
  fireEvent.touchMove(row, { touches: [point(55, 10)] })
  expect(group).toHaveAttribute("data-dragging")
  fireEvent.keyDown(trigger, { key: "Escape" })
  expect(group).not.toHaveAttribute("data-dragging")
  fireEvent.touchEnd(row, { touches: [], changedTouches: [point(55, 10)] })
  expect(trigger).toHaveFocus()
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  expect(select).not.toHaveBeenCalled()
})

it("preserves vertical scrolling and abandons a drag claimed by the browser", () => {
  const { trigger, row, group } = swipeSetup()
  fireEvent.touchStart(row, { touches: [point(120, 10)] })
  expect(fireEvent.touchMove(row, { touches: [point(115, 23)] })).toBe(true)
  expect(fireEvent.touchMove(row, { touches: [point(20, 25)] })).toBe(true)
  fireEvent.touchEnd(row, { touches: [] })
  fireEvent.touchStart(row, { touches: [point(120, 10)] })
  fireEvent.touchMove(row, { touches: [point(55, 10)], cancelable: false })
  expect(group).not.toHaveAttribute("data-dragging")
  fireEvent.touchEnd(row, { touches: [] })
  expect(trigger).toHaveAttribute("aria-expanded", "false")
})

it("a different finger cannot finish a pending refresh", () => {
  const onRefresh = vi.fn()
  render(<PullToRefresh onRefresh={onRefresh}>Messages</PullToRefresh>)
  const region = screen.getByRole("region")
  fireEvent.touchStart(region, { touches: [point(20, 20)] })
  fireEvent.touchMove(region, { touches: [point(20, 100)] })
  fireEvent.touchEnd(region, { touches: [point(20, 100)], changedTouches: [point(80, 90, 2)] })
  expect(onRefresh).not.toHaveBeenCalled()
})

function Pad({ gesture, name }: { gesture: TouchGesture; name: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const cancel = useTouchGesture(ref, gesture)
  return (
    <div ref={ref} key={name} onClick={cancel}>
      {name}
    </div>
  )
}

function makeGesture() {
  return { start: vi.fn(() => true), move: vi.fn(() => true), end: vi.fn() }
}

it("locks once at the threshold, uses the latest callbacks and cancels on a host change", () => {
  const initial = makeGesture()
  const latest = makeGesture()
  const { rerender, unmount } = render(<Pad gesture={initial} name="Gallery" />)
  const gallery = screen.getByText("Gallery")
  fireEvent.touchStart(gallery, { touches: [point(10, 20)] })
  expect(fireEvent.touchMove(gallery, { touches: [point(17, 15)] })).toBe(true)
  expect(initial.move).not.toHaveBeenCalled()
  expect(fireEvent.touchMove(gallery, { touches: [point(18, 15)] })).toBe(false)
  expect(initial.move).toHaveBeenCalledWith(8, -5, false)
  rerender(<Pad gesture={latest} name="Gallery" />)
  expect(fireEvent.touchMove(gallery, { touches: [point(12, 20)] })).toBe(false)
  expect(latest.move).toHaveBeenCalledWith(2, 0, true)
  rerender(<Pad gesture={latest} name="Inbox" />)
  expect(latest.end).toHaveBeenCalledExactlyOnceWith(true)
  fireEvent.touchEnd(gallery, { touches: [] })
  const inbox = screen.getByText("Inbox")
  fireEvent.touchStart(inbox, { touches: [point(10, 20)] })
  fireEvent.touchMove(inbox, { touches: [point(25, 15)] })
  fireEvent.touchEnd(inbox, { touches: [], changedTouches: [point(25, 15)] })
  expect(latest.end.mock.calls).toEqual([[true], [false]])
  unmount()
  fireEvent.touchStart(inbox, { touches: [point(10, 20)] })
  expect(latest.start).toHaveBeenCalledOnce()
})

it("cancels exactly once on a new contact, a lost touch or explicit cancellation", () => {
  const gesture = makeGesture()
  render(<Pad gesture={gesture} name="Gallery" />)
  const pad = screen.getByText("Gallery")
  const start = () => {
    fireEvent.touchStart(pad, { touches: [point(10, 20)] })
    fireEvent.touchMove(pad, { touches: [point(20, 20)] })
  }
  start()
  fireEvent.touchStart(pad, { touches: [point(25, 20), point(10, 5, 2)] })
  start()
  fireEvent.touchMove(pad, { touches: [point(60, 20, 2)] })
  start()
  fireEvent.touchCancel(pad)
  start()
  fireEvent.click(pad)
  fireEvent.touchEnd(pad, { touches: [] })
  expect(gesture.end.mock.calls).toEqual([[true], [true], [true], [true]])
})

it("cancels a refresh while preserving keyboard and screen reader alternatives", () => {
  const onRefresh = vi.fn()
  render(
    <PullToRefresh onRefresh={onRefresh}>
      <button>Reply</button>
    </PullToRefresh>,
  )
  const region = screen.getByRole("region")
  const reply = screen.getByRole("button", { name: "Reply" })
  fireEvent.touchStart(reply, { touches: [point(20, 20)] })
  expect(fireEvent.touchMove(reply, { touches: [point(20, 130)] })).toBe(true)
  fireEvent.touchStart(region, { touches: [point(20, 20)] })
  fireEvent.touchMove(region, { touches: [point(20, 110)] })
  expect(region).toHaveAttribute("data-ready")
  fireEvent.keyDown(region, { key: "Escape" })
  fireEvent.touchEnd(region, { touches: [], changedTouches: [point(20, 110)] })
  expect(region).not.toHaveAttribute("data-ready")
  expect(region).not.toHaveAttribute("data-pulling")
  expect(onRefresh).not.toHaveBeenCalled()
  expect(reply).toBeEnabled()
})

it("releases the host's active touch lock when unmounted", () => {
  const gesture = makeGesture()
  const { unmount } = render(<Pad gesture={gesture} name="Inbox" />)
  const pad = screen.getByText("Inbox")
  fireEvent.touchStart(pad, { touches: [point(10, 20)] })
  fireEvent.touchMove(pad, { touches: [point(50, 20)] })
  unmount()
  expect(gesture.end).toHaveBeenCalledExactlyOnceWith(true)
})

it("returns focus from a revealed command when swiped closed", () => {
  const { trigger, row, select } = swipeSetup()
  fireEvent.click(trigger)
  screen.getByRole("button", { name: "Pin" }).focus()
  fireEvent.touchStart(row, { touches: [point(20, 10)] })
  fireEvent.touchMove(row, { touches: [point(90, 10)] })
  fireEvent.touchEnd(row, { touches: [], changedTouches: [point(90, 10)] })
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  expect(trigger).toHaveFocus()
  expect(select).not.toHaveBeenCalled()
})

it("closes the actions when a host withdraws them before the next command", () => {
  const show = (available: boolean) => (
    <SwipeActions label="Draft" actions={available ? [{ id: "pin", label: "Pin", onSelect: vi.fn() }] : []}>
      Draft title
    </SwipeActions>
  )
  const { rerender } = render(show(true))
  fireEvent.click(screen.getByRole("button", { name: "Actions" }))
  expect(screen.getByRole("button", { name: "Pin" })).toBeEnabled()
  rerender(show(false))
  rerender(show(true))
  expect(screen.getByRole("button", { name: "Actions" })).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByRole("button", { name: "Pin" })).toBeNull()
})
