import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { LimoLocaleProvider } from "../src/locale.js"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  OfflineBanner,
  OnboardingChecklist,
  ProductTour,
  PullToRefresh,
  SessionTimeoutWarning,
  SwipeActions,
  UndoableAction,
  UnsavedChangesPrompt,
} from "../src/applications/guidance.js"

describe("Guidance and recovery", () => {
  it("shows completed steps and delegates checklist changes", async () => {
    const change = vi.fn()
    render(
      <OnboardingChecklist
        items={[
          { id: "profile", label: "Create a profile", completed: true },
          { id: "invite", label: "Invite someone", description: "Send a first invitation." },
        ]}
        onCheckedChange={change}
      />,
    )
    expect(screen.getByRole("checkbox", { name: "Create a profile" })).toBeChecked()
    expect(screen.getByRole("progressbar", { name: "Setup progress" })).toHaveAttribute(
      "aria-valuenow",
      "1",
    )
    await userEvent.click(screen.getByRole("checkbox", { name: "Invite someone" }))
    expect(change).toHaveBeenCalledExactlyOnceWith("invite", true)
  })

  it("navigates tour steps and returns focus to its launcher", async () => {
    const user = userEvent.setup()
    const complete = vi.fn()
    render(
      <ProductTour
        steps={[
          {
            id: "board",
            title: "Open the board",
            description: "Track today's work.",
            content: <img alt="Board preview" src="/board.png" />,
          },
          { id: "share", title: "Invite a collaborator", description: "Share the work with a teammate." },
        ]}
        onComplete={complete}
      />,
    )
    const launch = screen.getByRole("button", { name: "Start tour" })
    await user.click(launch)
    expect(screen.getByRole("dialog", { name: "Open the board" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByRole("dialog", { name: "Invite a collaborator" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Previous" }))
    expect(screen.getByRole("img", { name: "Board preview" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Done" }))
    expect(complete).toHaveBeenCalledOnce()
    expect(launch).toHaveFocus()
  })

  it("warns on dirty navigation, retains work on cancel, and delegates confirmed departure", async () => {
    const user = userEvent.setup()
    const leave = vi.fn()
    const { rerender } = render(<UnsavedChangesPrompt dirty onLeave={leave} />)
    const unload = new Event("beforeunload", { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
    await user.click(screen.getByRole("button", { name: "Leave page" }))
    expect(screen.getByRole("dialog", { name: "Unsaved changes" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    expect(leave).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Leave page" }))
    await user.click(screen.getByRole("button", { name: "Discard changes" }))
    expect(leave).toHaveBeenCalledOnce()
    rerender(<UnsavedChangesPrompt dirty={false} onLeave={leave} />)
    await user.click(screen.getByRole("button", { name: "Leave page" }))
    expect(leave).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("skips the unload warning only for the confirmed departure", async () => {
    const user = userEvent.setup()
    const canLeave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }))
    const depart = vi.fn(canLeave)
    render(<UnsavedChangesPrompt dirty onLeave={depart} />)
    await user.click(screen.getByRole("button", { name: "Leave page" }))
    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    expect(canLeave()).toBe(false)
    await user.click(screen.getByRole("button", { name: "Leave page" }))
    await user.click(screen.getByRole("button", { name: "Discard changes" }))
    expect(depart).toHaveReturnedWith(true)
    expect(canLeave()).toBe(false)
  })

  it("shows offline state and keeps connection recovery delegated", async () => {
    const retry = vi.fn()
    const { rerender } = render(<OfflineBanner online={false} onRetry={retry} />)
    expect(screen.getByRole("status")).toHaveTextContent("You're offline")
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(retry).toHaveBeenCalledOnce()
    rerender(<OfflineBanner online={false} />)
    expect(screen.getByRole("status")).toHaveTextContent("You're offline.")
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument()
    rerender(<OfflineBanner online onRetry={retry} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("announces an approaching session deadline and expires once", async () => {
    vi.useFakeTimers()
    try {
      const expire = vi.fn()
      const now = Date.now()
      render(<SessionTimeoutWarning expiresAt={now + 2000} warnBefore={5000} onExpire={expire} />)
      expect(screen.getByRole("status")).toHaveTextContent("Session expiring")
      await act(async () => vi.advanceTimersByTimeAsync(2000))
      expect(screen.getByRole("alert")).toHaveTextContent("Session expired")
      await act(async () => vi.advanceTimersByTimeAsync(3000))
      expect(expire).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })

  it("can reverse an applied change inside its undo window", async () => {
    const user = userEvent.setup()
    const apply = vi.fn()
    const undo = vi.fn()
    render(<UndoableAction label="Archive" onApply={apply} onUndo={undo} />)
    await user.click(screen.getByRole("button", { name: "Archive" }))
    await user.click(await screen.findByRole("button", { name: "Undo" }))
    expect(apply).toHaveBeenCalledOnce()
    expect(undo).toHaveBeenCalledOnce()
    expect(await screen.findByRole("button", { name: "Archive" })).toBeEnabled()
  })
})

const touch = (x: number, y: number) => ({ identifier: 1, clientX: x, clientY: y })

describe("Touch gestures and visible alternatives", () => {
  it("refreshes only after a qualifying pull at the scroll origin or a button click", async () => {
    const refresh = vi.fn()
    render(
      <PullToRefresh onRefresh={refresh}>
        <article>Current data</article>
      </PullToRefresh>,
    )
    const area = screen.getByRole("region", { name: "Refreshable content" })
    fireEvent.touchStart(area, { touches: [touch(20, 20)] })
    fireEvent.touchMove(area, { touches: [touch(21, 40)] })
    fireEvent.touchEnd(area, { touches: [], changedTouches: [touch(21, 40)] })
    expect(refresh).not.toHaveBeenCalled()
    fireEvent.touchStart(area, { touches: [touch(20, 20)] })
    fireEvent.touchMove(area, { touches: [touch(21, 122)] })
    fireEvent.touchEnd(area, { touches: [], changedTouches: [touch(21, 122)] })
    expect(refresh).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }))
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it("reveals the same swipe actions through a gesture or the keyboard-accessible trigger", async () => {
    const archive = vi.fn()
    render(
      <SwipeActions label="Draft" actions={[{ id: "archive", label: "Archive", onSelect: archive }]}>
        Meeting notes
      </SwipeActions>,
    )
    const region = screen.getByRole("group", { name: "Draft" })
    const menu = within(region).getByRole("button", { name: "Actions" })
    expect(menu).toHaveAttribute("aria-expanded", "false")
    const row = within(region).getByText("Meeting notes")
    fireEvent.touchStart(row, { touches: [touch(125, 25)] })
    fireEvent.touchMove(row, { touches: [touch(40, 26)] })
    fireEvent.touchEnd(row, { touches: [], changedTouches: [touch(40, 26)] })
    expect(menu).toHaveAttribute("aria-expanded", "true")
    await userEvent.click(within(region).getByRole("button", { name: "Archive" }))
    expect(archive).toHaveBeenCalledOnce()
    expect(menu).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    expect(menu).toHaveAttribute("aria-expanded", "true")
  })
})

it("localizes an in-progress product tour without losing the selected step or caller content", async () => {
  const user = userEvent.setup()
  const complete = vi.fn()
  const steps = [
    { id: "one", title: "Original step one", description: "Original content" },
    { id: "two", title: "Original step two" },
  ]
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <ProductTour steps={steps} onComplete={complete} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Start tour" }))
  await user.click(screen.getByRole("button", { name: "Next" }))
  expect(screen.getByRole("dialog", { name: "Original step two" })).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ProductTour steps={steps} onComplete={complete} />
    </LimoLocaleProvider>,
  )
  const panel = screen.getByRole("dialog", { name: "Original step two" })
  expect(within(panel).getByRole("status")).toHaveTextContent("第 2 步 / 共 2 步")
  await user.click(within(panel).getByRole("button", { name: "完成" }))
  expect(complete).toHaveBeenCalledOnce()
})

it("translates an already-present undo error without retrying the host action", async () => {
  const apply = vi.fn().mockRejectedValue(new Error("hidden host error"))
  const undo = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <UndoableAction label="Original action" onApply={apply} onUndo={undo} />
    </LimoLocaleProvider>,
  )
  await userEvent.click(screen.getByRole("button", { name: "Original action" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not apply the change.")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <UndoableAction label="Original action" onApply={apply} onUndo={undo} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("alert")).toHaveTextContent("无法应用更改。")
  expect(screen.getByRole("button", { name: "Original action" })).toBeVisible()
  expect(apply).toHaveBeenCalledOnce()
  expect(undo).not.toHaveBeenCalled()
})
