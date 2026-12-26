import { render } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { animateLimo, useLimoMotion, type LimoMotionPreset } from "../src"

function mockTarget(el: HTMLElement = document.createElement("div")) {
  if (!el.isConnected) render(<div />).container.appendChild(el)
  el.style.setProperty("--limo-speed", "1.5")
  el.style.setProperty("--limo-ease", "linear")
  const cancel = vi.fn()
  const animate = vi.fn((_frames: Keyframe[], _options: KeyframeAnimationOptions) => ({
    get playState() {
      return cancel.mock.calls.length ? "idle" : "running"
    },
    cancel,
    effect: { target: el },
    addEventListener: vi.fn(),
  }))
  Object.defineProperty(el, "animate", { value: animate })
  return { el, animate, cancel }
}

it("drives distinct motion from the public API and local tokens", () => {
  const { el, animate } = mockTarget()
  el.style.direction = "rtl"
  const presets: LimoMotionPreset[] = ["step", "reveal", "filter", "lift", "confirm", "invalid"]
  for (const preset of presets) {
    const { el, animate } = mockTarget()
    expect(animateLimo(el, { preset })).toBeTruthy()
    const [frames, options] = animate.mock.calls[0]
    if (preset === "reveal") expect(frames.at(-1)).toMatchObject({ transform: "scaleX(0)", opacity: "0" })
    else expect(frames.at(-1)).toMatchObject({ transform: "none", opacity: "1" })
    expect(options.duration).toBe(preset === "filter" ? 195 : 330)
    expect(options.easing).toBe("linear")
    const travel = frames.map((frame) => frame.transform)
    if (preset === "filter") expect(travel).toEqual(["none", "none"])
    if (preset === "invalid") expect(travel.slice(1, -1)).toEqual(["translateX(-3px)", "translateX(2px)"])
    if (preset === "confirm") expect(travel.slice(0, 2)).toEqual(["scale(0.82)", "scale(1.06)"])
    if (preset === "lift") expect(travel[0]).toContain("translateY")
    if (preset === "reveal") expect(travel[0]).toBe("scaleX(1)")
  }
  animateLimo(el, { preset: "step" })
  expect(animate.mock.calls[0][0][0].transform).toContain("-1")
})

it("cancels on disable or reduced motion and falls back safely without valid timing", () => {
  const { el, cancel, animate } = mockTarget()
  const media = window.matchMedia("test")
  const listen = vi.spyOn(media, "addEventListener")
  vi.spyOn(window, "matchMedia").mockReturnValue(media)
  animateLimo(el, { preset: "lift" })
  const stop = listen.mock.calls[0][1] as EventListener
  stop(new Event("change"))
  expect(cancel).toHaveBeenCalledOnce()
  el.style.setProperty("--limo-speed", "0")
  expect(animateLimo(el, { preset: "filter" })).toBeUndefined()
  expect(animateLimo(document.createElement("div"), { preset: "step" })).toBeUndefined()
  expect(animate).toHaveBeenCalledOnce()
  el.style.setProperty("--limo-speed", "1")
  animate.mockImplementation(() => {
    throw new TypeError("invalid easing")
  })
  expect(animateLimo(el, { preset: "lift" })).toBeUndefined()
})

it("does not replay edits and samples the visible frame before a reversal", () => {
  function Steps({ step, disabled = false }: { step: number; disabled?: boolean }) {
    const ref = useLimoMotion<HTMLDivElement>(step, { preset: "step", disabled })
    return <div ref={ref}>{step}</div>
  }
  const { container, rerender, unmount } = render(<Steps step={0} />)
  const { el, animate, cancel } = mockTarget(container.firstElementChild as HTMLElement)
  rerender(<Steps step={0} />)
  expect(animate).not.toHaveBeenCalled()
  rerender(<Steps step={2} />)
  el.style.transform = "translateX(3px)"
  el.style.opacity = "0.85"
  rerender(<Steps step={1} />)
  expect(animate.mock.calls[1][0][0]).toEqual({ opacity: "0.85", transform: "translateX(3px)" })
  expect(cancel).toHaveBeenCalledOnce()
  rerender(<Steps step={1} disabled />)
  expect(cancel).toHaveBeenCalledTimes(2)
  rerender(<Steps step={0} />)
  expect(animate.mock.calls[2][0][0].transform).toContain("-1")
  unmount()
  expect(cancel).toHaveBeenCalledTimes(3)
})

it("releases the preference listener on completion without cancelling a successor", () => {
  const { el, animate, cancel } = mockTarget()
  const media = window.matchMedia("test")
  const remove = vi.spyOn(media, "removeEventListener")
  vi.spyOn(window, "matchMedia").mockReturnValue(media)
  el.style.setProperty("--limo-duration", "180ms")
  const first = animateLimo(el, { preset: "step" })
  expect(animate.mock.calls[0][1].duration).toBe(180)
  animateLimo(el, { preset: "step", reverse: true })
  const finish = vi
    .mocked(first!.addEventListener)
    .mock.calls.find(([name]) => name === "finish")![1] as EventListener
  finish(new Event("finish"))
  expect(remove).toHaveBeenCalledOnce()
  expect(cancel).toHaveBeenCalledOnce()
  expect(animateLimo(el, { preset: "step", disabled: true })).toBeUndefined()
  expect(cancel).toHaveBeenCalledTimes(2)
})

it("skips motion in a reduced-motion realm, even with a local duration", () => {
  const { el, animate } = mockTarget()
  const media = window.matchMedia("test")
  vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true })
  expect(animateLimo(el, { preset: "confirm" })).toBeUndefined()
  expect(animate).not.toHaveBeenCalled()
})
