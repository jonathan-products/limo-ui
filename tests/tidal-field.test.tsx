import { render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import { TidalField } from "../src/index"

afterEach(() => vi.unstubAllGlobals())

function capture() {
  let data = new Uint8ClampedArray()
  const putImageData = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    createImageData(width: number, height: number) {
      data = new Uint8ClampedArray(width * height * 4)
      return { data, width, height }
    },
    putImageData,
  } as unknown as CanvasRenderingContext2D)
  vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  const next = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(17)
  const cancel = vi.spyOn(window, "cancelAnimationFrame")
  return { next, cancel, putImageData, pixels: () => data.slice() }
}

it("can serve as artwork or a decorative backdrop before hydration", () => {
  expect(renderToString(<TidalField label="Waves" />)).toContain('aria-label="Waves"')
  expect(renderToString(<TidalField />)).toContain('aria-hidden="true"')
})

it("redraws a still frame on level and palette changes in reduced motion", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const { next, pixels } = capture()
  const view = render(<TidalField label="潮汐" level={0} />)
  expect(screen.getByRole("img", { name: "潮汐" })).toBeVisible()
  const low = pixels()
  expect(low[2]).toBeGreaterThan(low[0])
  view.rerender(<TidalField level={100} />)
  const high = pixels()
  expect(high.filter((channel, i) => Math.abs(channel - low[i]) > 25).length).toBeGreaterThan(
    low.length / 10,
  )
  view.rerender(<TidalField material="ink" />)
  expect(pixels()[0]).toBeGreaterThan(180)
  view.rerender(<TidalField material="film" />)
  expect(pixels()[0]).toBeGreaterThan(pixels()[2])
  expect(next).not.toHaveBeenCalled()
})

it("keeps one animation alive through changes and cancels it on pause and unmount", () => {
  const { next, cancel, putImageData } = capture()
  const view = render(<TidalField />)
  next.mock.calls[0][0](100)
  next.mock.calls[1][0](150)
  expect(putImageData.mock.calls.length).toBeGreaterThan(1)
  const count = putImageData.mock.calls.length
  view.rerender(<TidalField level={58} />)
  view.rerender(<TidalField level={63} />)
  expect(putImageData).toHaveBeenCalledTimes(count)
  expect(next).toHaveBeenCalledTimes(3)
  view.rerender(<TidalField paused level={63} />)
  expect(putImageData).toHaveBeenCalledTimes(count + 1)
  expect(cancel).toHaveBeenCalledWith(17)
  view.rerender(<TidalField level={63} />)
  expect(next).toHaveBeenCalledTimes(4)
  view.unmount()
  expect(cancel).toHaveBeenCalledTimes(2)
})

it("suspends offscreen or hidden fields and ignores observer callbacks after unmount", () => {
  const { next, cancel } = capture()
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
  const show = () =>
    callbacks[0](
      [{ isIntersecting: true } as IntersectionObserverEntry],
      observer as unknown as IntersectionObserver,
    )
  const view = render(<TidalField />)
  expect(next).not.toHaveBeenCalled()
  show()
  expect(next).toHaveBeenCalledOnce()
  vi.spyOn(document, "hidden", "get").mockReturnValue(true)
  document.dispatchEvent(new Event("visibilitychange"))
  expect(cancel).toHaveBeenCalledOnce()
  vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  document.dispatchEvent(new Event("visibilitychange"))
  expect(next).toHaveBeenCalledTimes(2)
  view.unmount()
  expect(observer.disconnect).toHaveBeenCalledOnce()
  show()
  expect(next).toHaveBeenCalledTimes(2)
})

it("leaves a named image in browsers without a canvas context", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
  render(<TidalField label="Sea" />)
  expect(screen.getByRole("img", { name: "Sea" })).toBeInTheDocument()
})

it("samples the middle of a landscape cover, reusing the buffer until its size tier changes", () => {
  const callbacks: ResizeObserverCallback[] = []
  const observer = { observe: vi.fn(), disconnect: vi.fn() }
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback)
        return observer
      }
    },
  )
  const { next, pixels, putImageData } = capture()
  const view = render(<TidalField paused />)
  const canvas = view.container.querySelector("canvas")!
  const portrait = pixels()
  view.rerender(<TidalField paused expanded />)
  const resize = (width: number, height: number) => {
    callbacks[0](
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      observer as unknown as ResizeObserver,
    )
  }
  resize(1440, 858)
  expect(canvas.width).toBeGreaterThan(800)
  expect(canvas.width * canvas.height).toBeLessThanOrEqual(500000)
  const buffer = putImageData.mock.lastCall![0]
  const landscape = pixels()
  // The same points in world space should keep their color after cropping.
  let difference = 0
  let samples = 0
  for (let y = 160; y < 416; y += 4) {
    const row = Math.round(canvas.height / 2 + ((y - 288) * canvas.width) / 432)
    for (let x = 0; x < 432; x += 4) {
      const col = Math.round((x * canvas.width) / 432)
      difference += Math.abs(
        landscape[(row * canvas.width + col) * 4 + 1] - portrait[(y * 432 + x) * 4 + 1],
      )
      samples++
    }
  }
  expect(difference / samples).toBeLessThan(15)
  resize(1430, 850)
  view.rerender(<TidalField paused expanded level={70} />)
  expect(putImageData.mock.lastCall![0]).toBe(buffer)
  resize(390, 800)
  expect(canvas.width).toBe(432)
  expect(canvas.height).toBe(576)
  resize(1920, 830)
  expect(canvas.width).toBeGreaterThan(800)
  view.rerender(<TidalField paused />)
  expect(canvas.width).toBe(432)
  expect(next).not.toHaveBeenCalled()
  view.unmount()
  expect(observer.disconnect).toHaveBeenCalled()
})
