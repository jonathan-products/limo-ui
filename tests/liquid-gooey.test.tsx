import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import * as Limo from "../src"
import { LiquidGooey, LiquidGooeyItem } from "../src/foundations/LiquidGooey"

afterEach(() => vi.unstubAllGlobals())

function mockBox(element: Element, box: { x: number; y: number; width: number; height: number }) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: box.x,
    y: box.y,
    left: box.x,
    top: box.y,
    width: box.width,
    height: box.height,
    right: box.x + box.width,
    bottom: box.y + box.height,
    toJSON() {
      return this
    },
  })
}

function stubMotion(matches: boolean) {
  const listeners = new Set<() => void>()
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: query.includes("prefers-reduced-motion") ? matches : false,
    onchange: null,
    addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
    dispatchEvent: () => true,
  }))
  return listeners
}

it("exports LiquidGooey from the public package and keeps child controls accessible", async () => {
  expect(Limo.LiquidGooey).toBeTypeOf("function")
  expect(Limo.LiquidGooeyItem).toBeTypeOf("function")
  const user = userEvent.setup()
  const onShare = vi.fn()
  const { container } = render(
    <LiquidGooey mode="morph">
      <button type="button" onClick={onShare}>
        Share
      </button>
      <LiquidGooeyItem>
        <button type="button">Copy link</button>
      </LiquidGooeyItem>
    </LiquidGooey>,
  )

  const share = screen.getByRole("button", { name: "Share" })
  await user.tab()
  expect(share).toHaveFocus()
  await user.keyboard("{Enter}")
  expect(onShare).toHaveBeenCalledOnce()
  await user.tab()
  expect(screen.getByRole("button", { name: "Copy link" })).toHaveFocus()

  const backdrop = container.querySelector(".limo-liquid-gooey-backdrop")
  const content = container.querySelector(".limo-liquid-gooey-content")
  expect(backdrop).toHaveAttribute("aria-hidden", "true")
  expect(content).not.toHaveAttribute("aria-hidden")
  expect(container.querySelector(".limo-liquid-gooey")).toHaveAttribute("data-mode", "morph")
  expect(container.querySelector("filter")).toBeTruthy()
})

it("places morph silhouettes behind measured items without filtering the content layer", () => {
  const { container } = render(
    <LiquidGooey mode="morph" intensity={0.8}>
      <LiquidGooeyItem>
        <button type="button">Share</button>
      </LiquidGooeyItem>
      <LiquidGooeyItem>
        <button type="button">Invite</button>
      </LiquidGooeyItem>
    </LiquidGooey>,
  )
  const root = container.querySelector<HTMLElement>(".limo-liquid-gooey")!
  const items = [...container.querySelectorAll<HTMLElement>(".limo-liquid-gooey-item")]
  mockBox(root, { x: 10, y: 20, width: 220, height: 40 })
  mockBox(items[0], { x: 10, y: 20, width: 72, height: 36 })
  mockBox(items[1], { x: 94, y: 20, width: 80, height: 36 })
  act(() => {
    root.dispatchEvent(new Event("pointerdown"))
    window.dispatchEvent(new Event("resize"))
  })

  const blobs = [...container.querySelectorAll<HTMLElement>(".limo-liquid-gooey-blob")]
  expect(blobs).toHaveLength(2)
  expect(blobs[0].style.transform).toContain("translate(")
  expect(Number.parseFloat(blobs[0].style.width)).toBeGreaterThan(0)
  expect(container.querySelector(".limo-liquid-gooey-content")).not.toHaveStyle({ filter: "url(#x)" })
  expect(root.style.getPropertyValue("--limo-gooey-intensity")).toBe("0.8")
})

it("follows the active item in move mode and accepts strength as an intensity alias", () => {
  const { container, rerender } = render(
    <LiquidGooey mode="move" strength={0.4}>
      <LiquidGooeyItem active>
        <button type="button" aria-pressed="true">
          Day
        </button>
      </LiquidGooeyItem>
      <LiquidGooeyItem>
        <button type="button" aria-pressed="false">
          Week
        </button>
      </LiquidGooeyItem>
    </LiquidGooey>,
  )
  const root = container.querySelector<HTMLElement>(".limo-liquid-gooey")!
  expect(root).toHaveAttribute("data-mode", "move")
  expect(root.style.getPropertyValue("--limo-gooey-intensity")).toBe("0.4")
  expect(container.querySelectorAll(".limo-liquid-gooey-blob")).toHaveLength(2)
  expect(container.querySelector('[data-role="lead"]')).toBeTruthy()
  expect(container.querySelector('[data-role="trail"]')).toBeTruthy()

  rerender(
    <LiquidGooey mode="move" intensity={1.8} paused>
      <LiquidGooeyItem>
        <button type="button" aria-pressed="false">
          Day
        </button>
      </LiquidGooeyItem>
      <LiquidGooeyItem active>
        <button type="button" aria-pressed="true">
          Week
        </button>
      </LiquidGooeyItem>
    </LiquidGooey>,
  )
  expect(root).toHaveAttribute("data-paused", "true")
  expect(root.style.getPropertyValue("--limo-gooey-intensity")).toBe("1")
})

it("turns the decorative layer off when disabled and keeps children usable", async () => {
  const user = userEvent.setup()
  const { container } = render(
    <LiquidGooey disabled>
      <button type="button">Share</button>
    </LiquidGooey>,
  )
  expect(container.querySelector(".limo-liquid-gooey")).toHaveAttribute("data-disabled", "true")
  expect(container.querySelector(".limo-liquid-gooey-backdrop")).toHaveAttribute("hidden")
  await user.click(screen.getByRole("button", { name: "Share" }))
  expect(screen.getByRole("button", { name: "Share" })).toBeEnabled()
})

it("snaps decorative motion when reduced motion is requested", () => {
  stubMotion(true)
  const { container } = render(
    <LiquidGooey>
      <button type="button">Share</button>
    </LiquidGooey>,
  )
  expect(container.querySelector(".limo-liquid-gooey")).toHaveAttribute("data-reduced-motion", "true")
})

it("renders on the server with a unique filter and intact children", () => {
  const html = renderToString(
    <LiquidGooey mode="morph" fill="currentColor">
      <button type="button">Share</button>
    </LiquidGooey>,
  )
  expect(html).toContain("Share")
  expect(html).toContain('aria-hidden="true"')
  expect(html).toContain("limo-liquid-gooey")
  expect(html).toContain("feGaussianBlur")
})

it("clamps invalid intensity, honors item fill and cleans up observers", () => {
  const observe = vi.fn()
  const disconnect = vi.fn()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = observe
      unobserve() {}
      disconnect = disconnect
    },
  )
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = observe
      disconnect = disconnect
      constructor(callback: IntersectionObserverCallback) {
        callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        )
      }
    },
  )
  const { container, unmount } = render(
    <LiquidGooey intensity={Number.NaN} fill="tomato">
      <LiquidGooeyItem fill="navy">
        <span>Ink</span>
      </LiquidGooeyItem>
    </LiquidGooey>,
  )
  const root = container.querySelector<HTMLElement>(".limo-liquid-gooey")!
  expect(root.style.getPropertyValue("--limo-gooey-intensity")).toBe("0.72")
  expect(root.style.getPropertyValue("--limo-gooey-fill")).toBe("tomato")
  unmount()
  expect(disconnect).toHaveBeenCalled()
})

it("falls back when motion listeners use the legacy API and ignores a missing observer", () => {
  const listeners = stubMotion(false)
  vi.stubGlobal("ResizeObserver", undefined)
  vi.stubGlobal("IntersectionObserver", undefined)
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  Object.defineProperty(media, "addEventListener", { value: undefined })
  const { unmount } = render(
    <LiquidGooey mode="move">
      <button type="button" aria-selected="true">
        Overview
      </button>
    </LiquidGooey>,
  )
  expect(listeners.size).toBeGreaterThan(0)
  unmount()
})
