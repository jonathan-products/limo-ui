import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { flushSync } from "react-dom"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import * as Limo from "../src"

afterEach(() => vi.unstubAllGlobals())

it("marks the activity effect as decorative and leaves the wrapped composer editable", async () => {
  const Composer = <Limo.ChatComposer label="Draft message" onSend={vi.fn()} />
  const { container } = render(
    "BorderBeam" in Limo ? <Limo.BorderBeam>{Composer}</Limo.BorderBeam> : Composer,
  )
  const input = screen.getByRole("textbox", { name: "Draft message" })
  await userEvent.tab()
  expect(input).toHaveFocus()
  await userEvent.type(input, "A new draft")
  expect(input).toHaveValue("A new draft")
  expect(container.querySelector(".limo-border-beam-effect")).toHaveAttribute("aria-hidden", "true")
})

it("keeps an opted-in audible conversation label and exposes an independently level-driven aura", () => {
  const VoiceStatus = <Limo.VoiceActivityIndicator state="listening" />
  const { container } = render(
    "VoiceAura" in Limo ? (
      <Limo.VoiceAura state="listening" level={0.5}>
        {VoiceStatus}
      </Limo.VoiceAura>
    ) : (
      VoiceStatus
    ),
  )
  expect(screen.getByText("Listening")).toBeVisible()
  const effect = container.querySelector<HTMLElement>(".limo-voice-aura-effect")
  expect(effect).toHaveAttribute("aria-hidden", "true")
  expect(effect?.style.getPropertyValue("--limo-aura-level")).toBe("0.5")
})

it("inherits the surface radius, allows a radius override, and reports a completed no-motion fade once", async () => {
  const onFadeOutEnd = vi.fn()
  const button = (radius: string) => <button style={{ borderRadius: radius }}>Send draft</button>
  const { container, rerender } = render(
    <Limo.BorderBeam onFadeOutEnd={onFadeOutEnd}>{button("12px 6px")}</Limo.BorderBeam>,
  )
  const root = container.querySelector<HTMLElement>(".limo-border-beam")!
  expect(root.style.getPropertyValue("--limo-effect-measured-radius")).toBe("12px 6px")
  rerender(<Limo.BorderBeam onFadeOutEnd={onFadeOutEnd}>{button("4px")}</Limo.BorderBeam>)
  await vi.waitFor(() => expect(root.style.getPropertyValue("--limo-effect-measured-radius")).toBe("4px"))
  rerender(
    <Limo.BorderBeam radius={20} active={false} onFadeOutEnd={onFadeOutEnd}>
      {button("4px")}
    </Limo.BorderBeam>,
  )
  expect(root.style.getPropertyValue("--limo-effect-radius")).toBe("20px")
  expect(onFadeOutEnd).toHaveBeenCalledOnce()
  rerender(
    <Limo.BorderBeam radius="var(--limo-radius-full)" active={false} onFadeOutEnd={onFadeOutEnd}>
      {button("4px")}
    </Limo.BorderBeam>,
  )
  expect(root.style.getPropertyValue("--limo-effect-radius")).toBe("var(--limo-radius-full)")
  expect(onFadeOutEnd).toHaveBeenCalledOnce()
})

function mockFrames() {
  const scheduled = new Map<number, FrameRequestCallback>()
  let count = 0
  let now = performance.now()
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    scheduled.set(++count, callback)
    return count
  })
  vi.stubGlobal("cancelAnimationFrame", (id: number) => scheduled.delete(id))
  function advance(frames: number) {
    for (let i = 0; i < frames; i++) {
      const next = [...scheduled.values()]
      scheduled.clear()
      now += 16
      for (const callback of next) callback(now)
    }
  }
  return { scheduled, advance }
}

it("uses and cleans up the legacy VoiceAura motion listener", () => {
  const motion = { matches: false, addListener: vi.fn(), removeListener: vi.fn() }
  vi.stubGlobal("matchMedia", () => motion)
  vi.stubGlobal("IntersectionObserver", undefined)
  const { container, rerender, unmount } = render(
    <Limo.VoiceAura state="listening" level={0}>
      <button>Voice</button>
    </Limo.VoiceAura>,
  )
  expect(motion.addListener).toHaveBeenCalledOnce()
  const sync = motion.addListener.mock.calls[0][0]
  motion.matches = true
  act(() => sync())
  rerender(
    <Limo.VoiceAura state="listening" level={0.62}>
      <button>Voice</button>
    </Limo.VoiceAura>,
  )
  const effect = container.querySelector<HTMLElement>(".limo-voice-aura-effect")!
  expect(effect.style.getPropertyValue("--limo-aura-level")).toBe("0.5")
  unmount()
  expect(motion.removeListener).toHaveBeenCalledExactlyOnceWith(sync)
})

it("smooths a getter in the decorative layer without re-rendering the surface and stops while hidden and offscreen", () => {
  const { scheduled, advance } = mockFrames()
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  const disconnect = vi.fn()
  let intersect!: (value: boolean) => void
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = (isIntersecting) =>
          callback(
            [{ isIntersecting } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          )
      }
      observe() {}
      disconnect() {
        disconnect()
      }
    },
  )
  let source = 0
  const getter = vi.fn(() => source)
  const getUserMedia = vi.fn()
  const AudioContext = vi.fn()
  vi.stubGlobal("navigator", Object.create(navigator, { mediaDevices: { value: { getUserMedia } } }))
  vi.stubGlobal("AudioContext", AudioContext)
  const Child = vi.fn(() => <button>Mute voice</button>)
  const child = <Child />
  const { container, rerender, unmount } = render(
    <Limo.VoiceAura state="listening" level={getter}>
      {child}
    </Limo.VoiceAura>,
  )
  const level = () =>
    Number(
      container
        .querySelector<HTMLElement>(".limo-voice-aura-effect")
        ?.style.getPropertyValue("--limo-aura-level"),
    )
  expect(getter).not.toHaveBeenCalled()
  act(() => intersect(true))
  source = 3
  advance(1)
  expect(level()).toBeGreaterThan(0)
  expect(level()).toBeLessThan(1)
  advance(40)
  expect(level()).toBe(1)
  source = 0
  advance(1)
  expect(level()).toBeGreaterThan(0.8)
  expect(level()).toBeLessThan(1)
  expect(Child).toHaveBeenCalledOnce()
  const calls = getter.mock.calls.length
  act(() => intersect(false))
  advance(10)
  expect(getter).toHaveBeenCalledTimes(calls)
  hidden.mockReturnValue(true)
  act(() => intersect(true))
  expect(scheduled.size).toBe(0)
  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event("visibilitychange"))
  expect(scheduled.size).toBe(1)
  const resumed = getter.mock.calls.length
  rerender(
    <Limo.VoiceAura state="muted" level={getter}>
      {child}
    </Limo.VoiceAura>,
  )
  advance(10)
  expect(level()).toBe(0)
  expect(getter).toHaveBeenCalledTimes(resumed)
  rerender(
    <Limo.VoiceAura state="thinking" level={getter}>
      {child}
    </Limo.VoiceAura>,
  )
  advance(10)
  expect(level()).toBe(0)
  expect(getter).toHaveBeenCalledTimes(resumed)
  rerender(
    <Limo.VoiceAura state="speaking" level={getter}>
      {child}
    </Limo.VoiceAura>,
  )
  expect(scheduled.size).toBe(1)
  rerender(
    <Limo.VoiceAura state="speaking" active={false} level={getter}>
      {child}
    </Limo.VoiceAura>,
  )
  expect(scheduled.size).toBe(0)
  unmount()
  expect(disconnect).toHaveBeenCalledOnce()
  expect(getUserMedia).not.toHaveBeenCalled()
  expect(AudioContext).not.toHaveBeenCalled()
})

it("renders the wrapper and host content without sampling a getter on the server", () => {
  const sample = vi.fn()
  const html = renderToString(
    <Limo.VoiceAura state="speaking" level={sample} radius={17}>
      <Limo.BorderBeam active={false}>
        <button>Record</button>
      </Limo.BorderBeam>
    </Limo.VoiceAura>,
  )
  expect(html).toContain(">Record</button>")
  expect(html).toContain("--limo-effect-radius:17px")
  expect(html.match(/aria-hidden="true"/g)).toHaveLength(2)
  expect(sample).not.toHaveBeenCalled()
})

it.each(["deactivate", "unmount"])(
  "leaves no new frames when its getter synchronously triggers %s",
  (action) => {
    const { scheduled, advance } = mockFrames()
    vi.stubGlobal("IntersectionObserver", undefined)
    let armed = false
    let perform = () => {}
    const getter = vi.fn(() => {
      if (armed) perform()
      return 1
    })
    function Host() {
      const [active, setActive] = useState(true)
      if (action === "deactivate") perform = () => flushSync(() => setActive(false))
      return (
        <Limo.VoiceAura state="listening" active={active} level={getter}>
          <button>Voice input</button>
        </Limo.VoiceAura>
      )
    }
    const app = render(<Host />)
    if (action === "unmount") perform = () => flushSync(app.unmount)
    getter.mockClear()
    armed = true
    act(() => advance(1))
    expect(getter).toHaveBeenCalledOnce()
    expect(scheduled.size).toBe(0)
  },
)

it("renders a CSS unit or variable radius without allowing extra inline declarations", () => {
  const bad = "12px;pointer-events:auto"
  const html = renderToString(
    <>
      <Limo.BorderBeam radius={bad}>
        <button>Run</button>
      </Limo.BorderBeam>
      <Limo.VoiceAura state="idle" radius={bad}>
        <button>Speak</button>
      </Limo.VoiceAura>
      <Limo.BorderBeam radius="var(--host-radius, 1rem)">
        <button>Stop</button>
      </Limo.BorderBeam>
      <Limo.VoiceAura state="idle" radius="1.5em">
        <button>Adjust</button>
      </Limo.VoiceAura>
    </>,
  )
  expect(html).not.toContain("pointer-events:auto")
  expect(html).toContain("--limo-effect-radius:var(--host-radius, 1rem)")
  expect(html).toContain("--limo-effect-radius:1.5em")
})
