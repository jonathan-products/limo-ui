import { it, expect, vi } from "vitest"
import { act, render } from "@testing-library/react"
import { AdaptivePanel } from "../src/workflows/AdaptivePanel"

it("follows the latest measurement during reflow and disconnects cleanly", () => {
  let resize: (sizes: { contentRect: { height: number } }[]) => void = () => {}
  const disconnect = vi.fn()
  vi.useFakeTimers()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: typeof resize) {
        resize = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  try {
    const { container, unmount } = render(<AdaptivePanel active={0}>A</AdaptivePanel>)
    act(() => resize([{ contentRect: { height: 76.2 } }]))
    vi.advanceTimersToNextFrame()
    expect(container.firstChild).toHaveStyle({ height: "77px" })
    act(() => {
      resize([{ contentRect: { height: 85 } }])
      expect(container.firstChild).toHaveAttribute("data-limo-growing")
      resize([{ contentRect: { height: 40 } }])
    })
    expect(container.firstChild).toHaveStyle({ height: "77px" })
    vi.advanceTimersToNextFrame()
    expect(container.firstChild).toHaveStyle({ height: "40px" })
    expect(container.firstChild).not.toHaveAttribute("data-limo-growing")
    const shell = container.firstElementChild!
    const inner = shell.firstElementChild!
    const notify = (type: string, propertyName = "height") =>
      inner.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { propertyName }))
    notify("transitionrun", "opacity")
    expect(inner).not.toHaveAttribute("data-limo-resizing")
    notify("transitionrun")
    notify("transitioncancel")
    vi.advanceTimersToNextFrame()
    notify("transitionrun")
    vi.advanceTimersToNextFrame()
    expect(inner).toHaveAttribute("data-limo-resizing")
    notify("transitionend")
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(inner).not.toHaveAttribute("data-limo-resizing")
    act(() => resize([{ contentRect: { height: 93 } }]))
    unmount()
    vi.advanceTimersToNextFrame()
    expect((shell as HTMLElement).style.height).toBe("40px")
    expect(disconnect).toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
