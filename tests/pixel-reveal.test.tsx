import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { PixelReveal } from "../src/ai/PixelReveal"
import * as artifacts from "../src/ai/artifacts"

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it("reserves the frame and provides a decorative mosaic during generation", () => {
  const { container } = render(<PixelReveal status="generating" alt="A mountain" aspectRatio={2} />)
  const frame = container.querySelector("figure")
  expect(parseFloat(frame?.style.aspectRatio ?? "")).toBe(2)
  expect(frame).toHaveAttribute("aria-busy", "true")
  expect(screen.getByRole("status")).toHaveTextContent("Generating image")
  expect(frame?.querySelector("canvas")).toHaveAttribute("aria-hidden", "true")
})

it("keeps the loaded image accessible and uses callbacks once per request", () => {
  const onLoad = vi.fn()
  const { container } = render(<PixelReveal status="ready" src="/a.jpg" alt="A mountain" onLoad={onLoad} />)
  const image = container.querySelector("img")!
  expect(screen.queryByRole("img", { name: "A mountain" })).toBeNull()
  fireEvent.load(image)
  fireEvent.load(image)
  expect(onLoad).toHaveBeenCalledTimes(1)
  expect(screen.getByRole("img", { name: "A mountain" })).toBe(image)
  expect(container.querySelector("canvas")).toHaveAttribute("data-complete", "")
  expect(queryBusy(container)).toBe("false")
})

it("does not request unsafe URLs and offers a named error status and retry", () => {
  const onError = vi.fn()
  const retry = vi.fn()
  const props = {
    status: "ready" as const,
    src: "data:image/svg+xml,unsafe",
    alt: "A mountain",
    labels: { error: "Could not load this result" },
    retry: <button onClick={retry}>Try again</button>,
    onError,
  }
  const { rerender, container } = render(<PixelReveal {...props} />)
  expect(container.querySelector("img")).toBeNull()
  expect(screen.getByRole("status")).toHaveTextContent("Could not load this result")
  expect(queryBusy(container)).toBe("false")
  fireEvent.click(screen.getByRole("button", { name: "Try again" }))
  rerender(<PixelReveal {...props} onError={() => onError()} />)
  expect(retry).toHaveBeenCalledTimes(1)
  expect(onError).toHaveBeenCalledTimes(1)
})

it("ignores a retired request and clears a failed image when a new request loads", () => {
  const onError = vi.fn()
  const onLoad = vi.fn()
  const view = (src: string) => (
    <PixelReveal status="ready" src={src} alt={src} onError={onError} onLoad={onLoad} />
  )
  const { container, rerender } = render(view("/a.jpg"))
  const retired = container.querySelector("img")!
  rerender(view("/b.jpg"))
  fireEvent.error(retired)
  expect(queryBusy(container)).toBe("true")
  const failed = container.querySelector("img")!
  fireEvent.error(failed)
  expect(onError).toHaveBeenCalledTimes(1)
  expect(screen.getByRole("status")).toHaveTextContent("Image unavailable")
  rerender(view("/c.jpg"))
  fireEvent.load(container.querySelector("img")!)
  expect(screen.getByRole("status")).toBeEmptyDOMElement()
  expect(screen.getByRole("img", { name: "/c.jpg" })).toHaveAttribute("src", "/c.jpg")
  expect(onLoad).toHaveBeenCalledTimes(1)
})

it("recognizes a cached successful image without waiting for a second load event", () => {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true)
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(80)
  vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(60)
  const onLoad = vi.fn()
  render(<PixelReveal status="ready" src="/cached.jpg" alt="Cached result" onLoad={onLoad} />)
  expect(screen.getByRole("img", { name: "Cached result" })).toBeVisible()
  expect(onLoad).toHaveBeenCalledTimes(1)
})

it("announces waiting in SSR without a source or browser event", () => {
  expect(renderToString(<PixelReveal status="generating" alt="A mountain" />)).toContain('role="status"')
})

it("preserves the prior artifact exports without exposing the image source helper", () => {
  expect(artifacts.GeneratedImageReveal).toBeTypeOf("function")
  expect(artifacts.GeneratedImageGallery).toBeTypeOf("function")
  expect(artifacts).not.toHaveProperty("imageSource")
})

function queryBusy(container: HTMLElement) {
  return container.querySelector("figure")?.getAttribute("aria-busy")
}

it("stops scheduling frames when hidden, offscreen, reduced, or unmounted", () => {
  const painter = mockMosaic()
  const { container, unmount } = render(<PixelReveal status="generating" alt="A mountain" />)
  const canvas = container.querySelector("canvas")!
  expect(painter.frames.size).toBe(0)

  painter.intersect(true)
  painter.tick(0)
  expect(canvas).toHaveAttribute("data-painted", "")
  expect(painter.context.fillRect).toHaveBeenCalled()
  expect(painter.frames.size).toBe(1)

  painter.intersect(false)
  expect(painter.frames.size).toBe(0)
  painter.intersect(true)
  expect(painter.frames.size).toBe(1)

  painter.hide(true)
  expect(painter.frames.size).toBe(0)
  painter.hide(false)
  expect(painter.frames.size).toBe(1)

  painter.reduce(true)
  expect(painter.frames.size).toBe(0)
  expect(canvas).not.toHaveAttribute("data-painted")
  painter.reduce(false)
  expect(painter.frames.size).toBe(1)

  unmount()
  expect(painter.frames.size).toBe(0)
  expect(painter.disconnect).toHaveBeenCalledTimes(1)
})

it("ignores a queued observer notification or frame that arrives after cleanup", () => {
  const painter = mockMosaic()
  const { unmount } = render(<PixelReveal status="generating" alt="A mountain" />)
  painter.intersect(true)
  const [queuedFrame] = painter.frames.values()
  expect(queuedFrame).toBeDefined()

  unmount()
  painter.intersect(true)
  expect(painter.frames.size).toBe(0)
  act(() => queuedFrame!(16))
  expect(painter.context.fillRect).not.toHaveBeenCalled()
  expect(painter.frames.size).toBe(0)
})

it("finishes a partial resolve without moving or replacing the live status", () => {
  const painter = mockMosaic()
  const { container, rerender } = render(<PixelReveal status="generating" alt="A mountain" />)
  const status = screen.getByRole("status")
  const canvas = container.querySelector("canvas")!
  painter.intersect(true)
  painter.tick(0)
  const mosaicCells = painter.context.fillRect.mock.calls.length
  expect(mosaicCells).toBeGreaterThan(2)
  rerender(<PixelReveal status="ready" alt="A mountain" src="/a.jpg" resolve="sweep" />)
  const image = container.querySelector("img")!
  Object.defineProperties(image, { naturalWidth: { value: 100 }, naturalHeight: { value: 75 } })
  fireEvent.load(image)

  expect(screen.getByRole("status")).toBe(status)
  expect(status).toBeEmptyDOMElement()
  expect(screen.getByRole("img", { name: "A mountain" })).toBe(image)
  expect(canvas).not.toHaveAttribute("data-complete")
  painter.intersect(true)
  for (let time = 30; time <= 280; time += 50) painter.tick(time)
  painter.context.fillRect.mockClear()
  painter.tick(330)
  expect(painter.context.drawImage).toHaveBeenLastCalledWith(image, 0, 0, 100, 75, 0, 0, 96, 72)
  const partialCells = painter.context.fillRect.mock.calls.length
  expect(partialCells).toBeGreaterThan(1)
  expect(partialCells).toBeLessThan(2 * mosaicCells - 1)

  for (let time = 380; time <= 580; time += 50) painter.tick(time)
  expect(canvas).not.toHaveAttribute("data-painted")
  expect(canvas).toHaveAttribute("data-complete", "")
  expect(painter.frames.size).toBe(0)
})

it("breaks from the current sweep without exposing more of the old image", () => {
  const painter = mockMosaic()
  const { container, rerender } = render(
    <PixelReveal status="ready" src="/a.jpg" alt="Old result" resolve="sweep" />,
  )
  const image = container.querySelector("img")!
  Object.defineProperties(image, { naturalWidth: { value: 100 }, naturalHeight: { value: 75 } })
  fireEvent.load(image)
  painter.intersect(true)
  for (let time = 0; time <= 200; time += 50) painter.tick(time)
  painter.context.fillRect.mockClear()
  painter.tick(250)
  const coveredBefore = painter.context.fillRect.mock.calls.slice(1)
  expect(coveredBefore.length).toBeGreaterThan(0)

  rerender(<PixelReveal status="generating" alt="New result" resolve="dissolve" />)
  painter.intersect(true)
  painter.context.fillRect.mockClear()
  painter.tick(300)
  expect(painter.context.fillRect.mock.calls.slice(1)).toEqual(coveredBefore)
  painter.context.fillRect.mockClear()
  painter.tick(350)
  expect(painter.context.fillRect.mock.calls.length).toBeGreaterThan(coveredBefore.length + 1)
})

it("honors and cleans up a legacy reduced-motion listener", () => {
  const painter = mockMosaic()
  const motion = { matches: false, addListener: vi.fn(), removeListener: vi.fn() }
  vi.stubGlobal("matchMedia", () => motion)
  const { container, unmount } = render(<PixelReveal status="generating" alt="Pending result" />)
  painter.intersect(true)
  painter.tick(0)
  expect(container.querySelector("canvas")).toHaveAttribute("data-painted")
  expect(motion.addListener).toHaveBeenCalledOnce()

  const sync = motion.addListener.mock.calls[0][0]
  motion.matches = true
  act(() => sync())
  expect(painter.frames.size).toBe(0)
  expect(container.querySelector("canvas")).not.toHaveAttribute("data-painted")
  unmount()
  expect(motion.removeListener).toHaveBeenCalledExactlyOnceWith(sync)
})

function mockMosaic() {
  const frames = new Map<number, FrameRequestCallback>()
  let handle = 0
  const context = { fillRect: vi.fn(), drawImage: vi.fn(), setTransform: vi.fn() }
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(96)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(72)
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  const motion = Object.assign(new EventTarget(), { matches: false })
  let observation: IntersectionObserverCallback
  const disconnect = vi.fn()
  vi.stubGlobal("matchMedia", () => motion)
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observation = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++handle, callback)
    return handle
  })
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id))

  return {
    context,
    disconnect,
    frames,
    hide(value: boolean) {
      hidden.mockReturnValue(value)
      act(() => document.dispatchEvent(new Event("visibilitychange")))
    },
    intersect(value: boolean) {
      act(() =>
        observation([{ isIntersecting: value } as IntersectionObserverEntry], {} as IntersectionObserver),
      )
    },
    reduce(value: boolean) {
      motion.matches = value
      act(() => motion.dispatchEvent(new Event("change")))
    },
    tick(time: number) {
      const callbacks = [...frames.values()]
      frames.clear()
      act(() => callbacks.forEach((callback) => callback(time)))
    },
  }
}
