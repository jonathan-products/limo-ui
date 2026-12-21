import { render } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { ReorderList } from "../src/ReorderList.js"

it("registers and cleans up reduced-motion changes on legacy media queries", () => {
  const addListener = vi.fn()
  const removeListener = vi.fn()
  vi.stubGlobal("matchMedia", () => ({ matches: false, addListener, removeListener }))
  try {
    const { unmount } = render(<ReorderList items={[]} />)
    expect(addListener).toHaveBeenCalledWith(expect.any(Function))
    unmount()
    expect(removeListener).toHaveBeenCalledWith(addListener.mock.calls[0][0])
  } finally {
    vi.unstubAllGlobals()
  }
})
