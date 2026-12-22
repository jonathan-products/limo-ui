import { render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import * as limo from "../src/index"

afterEach(() => vi.restoreAllMocks())

it("provides distinct still frames in reduced motion without scheduling animation", () => {
  expect(limo.ThinkingOrb, "the package should render an accessible stateful orb").toBeTypeOf("function")
  const arc = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    arc,
    fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const schedule = vi.spyOn(window, "requestAnimationFrame")
  try {
    const orb = render(<limo.ThinkingOrb state="thinking" size={20} />)
    const initial = arc.mock.calls.slice()
    expect(initial.length).toBeGreaterThan(0)
    expect(screen.getByRole("img", { name: "Thinking" })).toBeInTheDocument()

    arc.mockClear()
    orb.rerender(<limo.ThinkingOrb state="searching" size={20} label="Searching notes" />)
    expect(arc.mock.calls).not.toEqual(initial)
    expect(arc.mock.calls.length).toBeGreaterThan(0)
    expect(screen.getByRole("img", { name: "Searching notes" })).toBeInTheDocument()
    expect(schedule).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it("has a server-rendered accessible fallback and can be decorative", () => {
  expect(limo.ThinkingOrb).toBeTypeOf("function")
  expect(renderToString(<limo.ThinkingOrb state="working" />)).toContain('aria-label="Working"')
  expect(renderToString(<limo.ThinkingOrb state="idle" decorative />)).toContain('aria-hidden="true"')
})

it("ignores an observer notification already queued before unmount", () => {
  const callbacks: IntersectionObserverCallback[] = []
  const observer = { observe: vi.fn(), disconnect: vi.fn() }
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback)
        return observer
      }
    },
  )
  vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  const schedule = vi.spyOn(window, "requestAnimationFrame")
  try {
    const view = render(<limo.ThinkingOrb state="working" />)
    expect(callbacks).toHaveLength(1)
    expect(schedule).not.toHaveBeenCalled()
    view.unmount()
    expect(observer.disconnect).toHaveBeenCalledOnce()
    callbacks[0](
      [{ isIntersecting: true } as IntersectionObserverEntry],
      observer as unknown as IntersectionObserver,
    )
    expect(schedule).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
