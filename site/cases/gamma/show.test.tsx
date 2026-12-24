import { useState } from "react"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { Show } from "./Show"

function Preview({ locale = "en", count = 3 }: { locale?: "en" | "zh-CN"; count?: number }) {
  const [index, onIndex] = useState(0)
  return (
    <Show
      locale={locale}
      index={index}
      count={count}
      onIndex={onIndex}
      render={(n) => <h2>Frame {n + 1}</h2>}
    />
  )
}
const button = (name: string) => screen.getByRole("button", { name })
async function openShow() {
  const user = userEvent.setup()
  const trigger = button("Present")
  await user.click(trigger)
  const dialog = await screen.findByRole("dialog", { name: "Presentation" })
  await waitFor(() => expect(screen.getByRole("region", { name: "Slide 1 of 3" })).toHaveFocus())
  return { user, trigger, dialog }
}

it("navigates the current deck, retains a page across locales and restores the actual opener", async () => {
  const { rerender } = render(<Preview />)
  const { user, trigger } = await openShow()
  await user.click(button("Previous slide"))
  expect(screen.getByText("Frame 1")).toBeVisible()
  await user.keyboard("{ArrowRight}")
  expect(screen.getByText("Frame 2")).toBeVisible()
  await user.keyboard("{End}")
  expect(button("Next slide")).toHaveAttribute("aria-disabled", "true")
  await user.click(button("Next slide"))
  expect(screen.getByText("Frame 3")).toBeVisible()
  await user.keyboard("{ArrowLeft}")
  expect(screen.getByText("Frame 2")).toBeVisible()
  await user.keyboard("{Home}")
  await user.click(button("Next slide"))
  await user.click(button("Previous slide"))
  const stage = screen.getByRole("region", { name: "Slide 1 of 3" })
  fireEvent.keyDown(stage, { key: " ", ctrlKey: true })
  expect(screen.getByText("Frame 1")).toBeVisible()
  fireEvent.keyDown(stage, { key: " " })
  rerender(<Preview locale="zh-CN" />)
  expect(screen.getByRole("region", { name: "第 2 张，共 3 张" })).toBeVisible()
  expect(button("下一张")).toBeEnabled()
  await user.keyboard("{Escape}")
  await waitFor(() => expect(trigger).toHaveFocus())
  await user.click(button("演示"))
  expect(await screen.findByText("Frame 2")).toBeVisible()
  await user.click(button("结束演示"))
  await waitFor(() => expect(trigger).toHaveFocus())
})

it("handles empty decks and unavailable fullscreen without discarding playback", async () => {
  const { rerender } = render(<Preview count={0} />)
  expect(button("Present")).toBeDisabled()
  rerender(<Preview />)
  const { user } = await openShow()
  await user.click(button("Enter fullscreen"))
  expect(await screen.findByRole("alert")).toHaveTextContent("windowed")
  await user.click(button("Next slide"))
  expect(screen.getByText("Frame 2")).toBeVisible()
})

it("handles denied requests, retries, native exits and an exit from the presentation", async () => {
  render(<Preview />)
  const { user, dialog } = await openShow()
  const original = Object.getOwnPropertyDescriptor(document, "fullscreenElement")
  const originalExit = Object.getOwnPropertyDescriptor(document, "exitFullscreen")
  function change(node: Element | null) {
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: node })
    document.dispatchEvent(new Event("fullscreenchange"))
  }
  const enter = vi.fn(async () => change(dialog)).mockRejectedValueOnce(new Error("Denied"))
  const exit = vi.fn(async () => change(null)).mockRejectedValueOnce(new Error("Denied"))
  Object.defineProperty(dialog, "requestFullscreen", { value: enter })
  Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit })
  try {
    await user.click(button("Enter fullscreen"))
    expect(await screen.findByRole("alert")).toHaveTextContent("windowed")
    await user.click(button("Enter fullscreen"))
    expect(screen.queryByRole("alert")).toBeNull()
    await user.click(button("Exit fullscreen"))
    expect(await screen.findByRole("alert")).toHaveTextContent("Esc")
    await user.click(button("Exit fullscreen"))
    await user.click(button("Enter fullscreen"))
    act(() => change(null))
    await user.click(button("Enter fullscreen"))
    await user.click(button("End presentation"))
    expect(exit).toHaveBeenCalledTimes(3)
    expect(enter).toHaveBeenCalledTimes(4)
  } finally {
    for (const [key, descriptor] of [
      ["fullscreenElement", original],
      ["exitFullscreen", originalExit],
    ] as const) {
      if (descriptor) Object.defineProperty(document, key, descriptor)
      else Reflect.deleteProperty(document, key)
    }
  }
})
