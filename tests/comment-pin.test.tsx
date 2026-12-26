import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { CommentPin, type CommentPinThread } from "../src/applications/CommentPin"
import { LimoLocaleProvider } from "../src/locale"

const threads: CommentPinThread[] = [
  { id: "dock", x: 0.7, y: 0.8, author: "Lina", body: "Adjust shadows", unread: true },
  { id: "reflections", x: 0.7, y: 0.8, author: "Jay", body: "Keep the reflection" },
]

function Fixture({ reply = vi.fn(), resolve = vi.fn() }) {
  const [active, select] = useState<string | null>(null)
  return (
    <CommentPin
      label="Draft"
      threads={threads}
      activeId={active}
      onActiveChange={select}
      onReply={reply}
      onResolvedChange={resolve}
    >
      <img alt="Lake" />
    </CommentPin>
  )
}

describe("anchored discussions", () => {
  it("keeps the focused pin reachable when a resize merges it into another marker", () => {
    const spaced = [
      { ...threads[0], x: 0.12 },
      { ...threads[1], x: 0.33 },
    ]
    render(
      <CommentPin label="Review" threads={spaced} activeId={null} onActiveChange={vi.fn()}>
        <img alt="Lake" />
      </CommentPin>,
    )
    const frame = screen.getByRole("img").parentElement!
    function resize(width: number) {
      Object.defineProperties(frame, {
        clientWidth: { configurable: true, value: width },
        clientHeight: { configurable: true, value: 300 },
      })
      fireEvent(window, new Event("resize"))
    }
    resize(500)
    const second = screen.getByRole("button", { name: /Jay/ })
    second.focus()
    resize(224)
    expect(screen.getByRole("button", { name: /2 comments.*Jay/ })).toHaveFocus()
    resize(500)
    expect(screen.getByRole("button", { name: /Jay/ })).toHaveFocus()
  })

  it("keeps independent drafts across a cluster, dismissal and translation", async () => {
    const user = userEvent.setup()
    const reply = vi.fn()
    const resolve = vi.fn()
    const view = (locale: "en" | "zh-CN") => (
      <LimoLocaleProvider locale={locale}>
        <Fixture reply={reply} resolve={resolve} />
      </LimoLocaleProvider>
    )
    const { rerender } = render(view("en"))
    const cluster = screen.getByRole("button", { name: /2 comments.*Lina.*Jay.*Unread/ })
    await user.click(cluster)
    expect(cluster).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("Adjust shadows")).toBeVisible()
    await user.type(screen.getByRole("textbox"), "  Amber  ")
    await user.click(screen.getByRole("button", { name: "Next comment" }))
    expect(screen.getByText("Keep the reflection")).toBeVisible()
    expect(screen.getByRole("textbox")).toHaveValue("")
    await user.type(screen.getByRole("textbox"), "Blue")
    await user.keyboard("{Escape}")
    expect(cluster).toHaveFocus()
    expect(screen.queryByRole("textbox")).toBeNull()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("textbox")).toHaveValue("  Amber  ")
    await user.click(screen.getByRole("button", { name: "Send reply" }))
    expect(reply).toHaveBeenCalledExactlyOnceWith("dock", "Amber")
    expect(screen.getByRole("textbox")).toHaveFocus()
    expect(screen.getByRole("button", { name: "Send reply" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Previous comment" }))
    rerender(view("zh-CN"))
    expect(screen.getByRole("textbox", { name: "回复" })).toHaveValue("Blue")
    await user.click(screen.getByRole("button", { name: "解决批注" }))
    expect(resolve).toHaveBeenCalledExactlyOnceWith("reflections", true)
    expect(screen.getByRole("textbox")).toHaveValue("Blue")
    await user.click(screen.getByRole("button", { name: "关闭批注" }))
    expect(cluster).toHaveFocus()
  })

  it("takes Enter only after composition and keeps line breaks", async () => {
    const user = userEvent.setup()
    const reply = vi.fn()
    render(<Fixture reply={reply} />)
    await user.click(screen.getByRole("button", { name: /Lina/ }))
    const input = screen.getByRole("textbox")
    await user.type(input, "晴{Shift>}{Enter}{/Shift}湖")
    fireEvent.keyDown(input, { key: "Enter", isComposing: true })
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 })
    fireEvent.keyDown(input, { key: "Escape", isComposing: true })
    expect(reply).not.toHaveBeenCalled()
    expect(input).toHaveValue("晴\n湖")
    await user.keyboard("{Enter}")
    expect(reply).toHaveBeenCalledExactlyOnceWith("dock", "晴\n湖")
    expect(input).toHaveFocus()
  })

  it("respects a controlled selection veto and a rejected reply", async () => {
    const user = userEvent.setup()
    const onActiveChange = vi.fn()
    const onReply = vi.fn(() => false as const)
    const view = (activeId: string | null) => (
      <CommentPin
        label="Draft"
        threads={threads}
        activeId={activeId}
        onActiveChange={onActiveChange}
        onReply={onReply}
      >
        <img alt="Lake" />
      </CommentPin>
    )
    const { rerender } = render(view(null))
    await user.click(screen.getByRole("button", { name: /2 comments/ }))
    expect(onActiveChange).toHaveBeenCalledExactlyOnceWith("dock")
    expect(screen.queryByRole("textbox")).toBeNull()
    rerender(view("dock"))
    await user.type(screen.getByRole("textbox"), "Try again")
    await user.click(screen.getByRole("button", { name: "Send reply" }))
    expect(screen.getByRole("textbox")).toHaveValue("Try again")
    rerender(view("missing"))
    expect(screen.queryByRole("textbox")).toBeNull()
  })

  it("guards invalid coordinates and duplicate IDs, and leaves the media readable without comments", async () => {
    const user = userEvent.setup()
    const onResolvedChange = vi.fn()
    const props = { label: "Image", activeId: "dock", onActiveChange: vi.fn(), onResolvedChange }
    const invalid = { ...threads[1], x: Number.NaN }
    const done = { ...threads[0], resolved: true, x: 0, y: 1 }
    const { rerender } = render(
      <CommentPin {...props} threads={[invalid, done, threads[0]]}>
        <img alt="Lake" />
      </CommentPin>,
    )
    expect(screen.getByRole("button", { name: /Lina/ })).toHaveAttribute("aria-expanded", "true")
    expect(screen.queryByRole("textbox")).toBeNull()
    await user.click(screen.getByRole("button", { name: "Reopen comment" }))
    expect(onResolvedChange).toHaveBeenCalledExactlyOnceWith("dock", false)
    rerender(
      <CommentPin {...props} threads={[]}>
        <img alt="Lake" />
      </CommentPin>,
    )
    expect(screen.getByText("No comments")).toBeVisible()
    expect(screen.getByRole("img", { name: "Lake" })).toBeVisible()
    expect(screen.queryByRole("button")).toBeNull()
  })
})
