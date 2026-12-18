import { it, expect, vi } from "vitest"
import { act, render } from "@testing-library/react"
import { AdaptivePanel } from "../src/workflows/AdaptivePanel"

it("follows the latest measurement during reflow and disconnects cleanly", () => {
  let resize: (sizes: { contentRect: { height: number } }[]) => void = () => {}
  const disconnect = vi.fn()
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
    expect(container.firstChild).toHaveStyle({ height: "77px" })
    act(() => {
      resize([{ contentRect: { height: 85 } }])
      resize([{ contentRect: { height: 40 } }])
    })
    expect(container.firstChild).toHaveStyle({ height: "40px" })
    unmount()
    expect(disconnect).toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
