import { fireEvent, render, screen, act } from "@testing-library/react"
import { expect, it, vi, beforeEach, afterEach } from "vitest"
import { LimoLocaleProvider } from "@limo-ui/react"
import { TideCase } from "./TideCase"
import { copy } from "./copy"

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => cb(new Blob()))
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = vi.fn(() => "blob:local")
      static revokeObjectURL = vi.fn()
    },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }))
const textbox = () => screen.getByRole("textbox")
const send = () => fireEvent.keyDown(textbox(), { key: "Enter" })
const escape = () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })
const view = (zh = false) => (
  <LimoLocaleProvider locale={zh ? "zh-CN" : "en"}>
    <TideCase locale={zh ? "zh-CN" : "en"} />
  </LimoLocaleProvider>
)

it("yields the sample to user edits and cancels stale transitions", () => {
  const { rerender, container } = render(view())
  advance(180)
  expect(textbox()).toHaveValue("T")
  fireEvent.focus(textbox())
  fireEvent.change(textbox(), { target: { value: "Azure" } })
  rerender(view(true))
  expect(textbox()).toHaveValue("Azure")
  send()
  click("取消")
  advance(1500)
  expect(textbox()).toHaveValue("Azure")
  send()
  advance(1010)
  fireEvent.click(screen.getByText("胶片"))
  rerender(view())
  expect(screen.getByRole("radio", { name: "Film" })).toBeChecked()
  const submit = () => fireEvent.submit(container.querySelector("form")!)
  submit()
  advance(2200)
  expect(URL.createObjectURL).toHaveBeenCalled()
  click("Cancel")
  expect(URL.revokeObjectURL).toHaveBeenCalled()
  advance(3400)
  expect(screen.getByRole("radio", { name: "Film" })).toBeChecked()
  submit()
  advance(3050)
  expect(screen.getByText("Azure")).toBeVisible()
  const slider = screen.getByRole("slider")
  fireEvent.pointerDown(container.querySelector(".limo-slider-track")!)
  fireEvent.pointerUp(slider)
  fireEvent.change(slider, { target: { value: "89" } })
  click("Pause")
  click("Resume")
  click("Play finale")
  escape()
  expect(screen.getByRole("slider")).toBeInTheDocument()
  click("Play finale")
  advance(3400)
  click("Edit poster")
  click("Material")
  click("Edit prompt")
  expect(textbox()).toHaveValue("Azure")
})

it("skips narrative travel with reduced motion and releases local texture URLs", () => {
  const query = matchMedia("screen")
  vi.spyOn(window, "matchMedia").mockImplementation((media) => ({
    ...query,
    media,
    matches: media.includes("reduced-motion"),
  }))
  const { container } = render(view(true))
  expect(textbox()).toHaveValue(copy["zh-CN"].prompt)
  const file = new File(["test"], "sky.png", { type: "image/png" })
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } })
  send()
  fireEvent.click(screen.getByText("水墨"))
  fireEvent.submit(container.querySelector("form")!)
  expect(container.querySelector(".tide-texture")).toBeInTheDocument()
  expect(screen.getByText("潮 汐")).toBeVisible()
  click("播放片尾")
  expect(URL.revokeObjectURL).toHaveBeenCalled()
  click("重新开始")
  expect(textbox()).toHaveFocus()
  expect(textbox()).toHaveValue(copy["zh-CN"].prompt)
  send()
  expect(screen.queryByRole("radio", { checked: true })).toBeNull()
  fireEvent.click(screen.getByText("流光"))
  fireEvent.submit(container.querySelector("form")!)
  expect(container.querySelector(".tide-texture")).toBeNull()
  for (const [key, value] of Object.entries(copy.en)) {
    expect(value.trim()).toBeTruthy()
    expect(copy["zh-CN"][key as keyof typeof copy.en].trim()).toBeTruthy()
  }
})

it("submits the full suggestion when sent during the type-in", () => {
  render(view())
  advance(180)
  expect(textbox()).toHaveValue("T")
  send()
  click("Cancel")
  expect(textbox()).toHaveValue(copy.en.prompt)
  advance(2000)
  expect(textbox()).toHaveValue(copy.en.prompt)
})

it("distinguishes an explicitly entered caption from an identical sample", () => {
  const { rerender, container } = render(view())
  fireEvent.change(textbox(), { target: { value: copy.en.prompt } })
  send()
  advance(1010)
  fireEvent.click(screen.getByText("Glow"))
  fireEvent.submit(container.querySelector("form")!)
  advance(3050)
  rerender(view(true))
  expect(container.querySelector(".tide-base b")).toHaveTextContent(copy.en.prompt)
})
