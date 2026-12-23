import { LimoLocaleProvider } from "@limo-ui/react"
import { render, screen, fireEvent, act } from "@testing-library/react"
import { it, expect, vi, afterEach } from "vitest"
import { OpenCodeCase } from "./OpenCodeCase"
import { copy } from "./copy"
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }))
const input = () => screen.getByRole("textbox", { name: /Prompt|提示词/ })
const draft = (value: string) => fireEvent.change(input(), { target: { value } })
const enter = () => fireEvent.keyDown(input(), { key: "Enter" })
const next = () => act(() => vi.advanceTimersByTime(1700))
afterEach(() => vi.useRealTimers())
it("keeps matching, nonblank translations", () => {
  expect(Object.keys(copy.en)).toEqual(Object.keys(copy["zh-CN"]))
  for (const entries of Object.values(copy))
    expect(Object.values(entries).every((x) => x.trim())).toBe(true)
})
it("forks, stops, resumes, rejects a specific edit and retains a draft through translation", () => {
  vi.useFakeTimers()
  const ui = render(
    <LimoLocaleProvider locale="en">
      <OpenCodeCase />
    </LimoLocaleProvider>,
  )
  click("Fork after turn 1")
  draft("use sku")
  enter()
  click("Stop")
  next()
  click("Resume")
  next()
  next()
  draft("下一轮")
  ui.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <OpenCodeCase locale="zh-CN" />
    </LimoLocaleProvider>,
  )
  expect(input()).toHaveValue("下一轮")
  click("拒绝")
  expect(screen.getByText(copy["zh-CN"].denied)).toBeVisible()
})
it("can clear a filtered tree, recover a failed fork and go back to its parent", () => {
  vi.useFakeTimers()
  render(<OpenCodeCase />)
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "xxxx" } })
  expect(screen.getByText("No matching sessions")).toBeVisible()
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } })
  fireEvent.click(screen.getByText("Try a shallow copy"))
  click("Retry with Atlas")
  next()
  next()
  click("Approve")
  next()
  expect(screen.getByText(copy.en.passed)).toBeVisible()
  click("Open parent")
  click("Undo turn")
  expect(input()).toHaveValue(copy.en.patch)
  click("Redo turn")
  expect(input()).toHaveValue("")
})
it("creates a plan and applies the suggested change, including slash commands", () => {
  vi.useFakeTimers()
  render(<OpenCodeCase />)
  draft("/new")
  enter()
  click("Explain the tie")
  enter()
  next()
  next()
  click("Apply the fix")
  enter()
  next()
  next()
  click("Approve")
  next()
  expect(screen.getByText(copy.en.passed)).toBeVisible()
  draft("/oops")
  enter()
  expect(screen.getByRole("alert")).toHaveTextContent(copy.en.unknown)
})

it("configures tools, unblocks a call and cancels without writing", async () => {
  render(<OpenCodeCase />)
  click("New session")
  fireEvent.click(screen.getByRole("radio", { name: "Build" }))
  click(/Model · Atlas/)
  fireEvent.click(await screen.findByRole("checkbox", { name: "Read" }))
  click("Close")
  draft("sort")
  click("Send prompt")
  click("Enable & continue")
  click("Cancel run")
  expect(screen.getByText(copy.en.canceled)).toBeVisible()
})
it("opens commands with the keyboard and switches compare targets", async () => {
  render(<OpenCodeCase />)
  fireEvent.click(screen.getByText("Try a shallow copy"))
  fireEvent.click(screen.getByRole("radio", { name: "Original" }))
  fireEvent.keyDown(window, { ctrlKey: true, key: "k" })
  expect(await screen.findByRole("dialog", { name: "Commands" })).toBeVisible()
  click("Close")
})
