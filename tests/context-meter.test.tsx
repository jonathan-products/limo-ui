import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ContextMeter, LimoLocaleProvider } from "@limo-ui/react"

const segments = [
  { label: "Chat", value: 42300 },
  { label: "Files", value: 21800, color: "purple" },
  { label: "Tools", value: 12100 },
]

describe("ContextMeter", () => {
  it("exposes the aggregate once, with independently inspectable segments and unused capacity", async () => {
    const user = userEvent.setup()
    render(<ContextMeter label="Tokens" max={128000} segments={segments} />)
    const meter = screen.getByRole("meter", { name: "Tokens" })
    expect(meter).toHaveAttribute("aria-valuenow", "76200")
    expect(meter).toHaveAttribute("aria-valuemax", "128000")
    const chat = screen.getByRole("button", { name: /Chat.*42,300.*33.05%/ })
    const remaining = screen.getByRole("button", { name: /Remaining.*51,800.*40.47%/ })
    expect(meter).not.toContainElement(chat)
    await user.hover(chat)
    expect(screen.getByRole("tooltip")).toHaveTextContent(/Chat.*42,300.*33.05%/)
    expect(chat).toHaveAttribute("data-active")
    expect(screen.getByText("Chat", { selector: "label span" }).closest("label")).toHaveAttribute(
      "data-active",
    )
    await user.hover(remaining)
    expect(chat).toHaveAttribute("data-muted")
    expect(screen.getByRole("tooltip")).toHaveTextContent(/Remaining.*51,800.*40.47%/)
    await user.unhover(remaining)
    expect(screen.queryByRole("tooltip")).toBeNull()
  })

  it("restores keyboard inspection after a hover, dismisses with Escape and keeps tap selection until dismissed", async () => {
    const user = userEvent.setup()
    render(<ContextMeter max={128000} segments={segments} />)
    const [chat, files] = screen.getAllByRole("button")
    await user.tab()
    expect(chat).toHaveFocus()
    expect(screen.getByRole("tooltip")).toHaveTextContent("42,300")
    await user.hover(files)
    expect(screen.getByRole("tooltip")).toHaveTextContent("21,800")
    await user.unhover(files)
    expect(screen.getByRole("tooltip")).toHaveTextContent("42,300")
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("tooltip")).toBeNull()
    expect(chat).toHaveFocus()
    await user.tab()
    expect(files).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(files).toHaveAttribute("aria-pressed", "true")
    await user.keyboard("{Escape}")
    expect(files).toHaveAttribute("aria-pressed", "false")
    fireEvent.pointerEnter(chat, { pointerType: "touch" })
    expect(screen.queryByRole("tooltip")).toBeNull()
    fireEvent.click(chat)
    expect(screen.getByRole("tooltip")).toHaveTextContent("42,300")
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("tooltip")).toBeNull()
  })

  it("links legend inspection, retains exact decimals and reports true capacity usage over the limit", async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <ContextMeter
        max={5}
        segments={[
          { label: "Invalid", value: NaN },
          { label: "Long label", value: 6.123456 },
          { label: "Missing", value: -1 },
        ]}
      />,
    )
    expect(screen.getAllByRole("button")).toHaveLength(1)
    const item = screen.getByRole("button", { name: /Long label.*6.123456.*122.47%/ })
    const key = screen.getByText("Long label")
    await user.hover(key)
    expect(item).toHaveAttribute("data-active")
    await user.click(key)
    expect(item).toHaveAttribute("aria-pressed", "true")
    await user.unhover(key)
    expect(screen.getByRole("tooltip")).toHaveTextContent("6.123456")
    await user.click(item)
    expect(screen.queryByRole("tooltip")).toBeNull()
    await user.unhover(item)
    await user.hover(item)
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("tooltip")).toBeNull()
    await user.click(item)
    rerender(<ContextMeter max={0} segments={[]} />)
    expect(screen.queryByRole("tooltip")).toBeNull()
    const remaining = screen.getByRole("button", { name: /Remaining.*1.*100%/ })
    expect(remaining).toBeVisible()
    expect(remaining).not.toHaveAttribute("data-muted")
    rerender(
      <ContextMeter
        max={5}
        segments={[
          { label: "Invalid", value: 0 },
          { label: "Long label", value: 7 },
        ]}
      />,
    )
    expect(screen.queryByRole("tooltip")).toBeNull()
  })

  it("leaves another control's Escape handler available during pointer preview", async () => {
    const user = userEvent.setup()
    const handleKey = vi.fn()
    render(
      <>
        <input onKeyDown={handleKey} />
        <ContextMeter max={100} segments={[]} />
      </>,
    )
    await user.tab()
    await user.hover(screen.getByRole("button"))
    await user.keyboard("{Escape}")
    expect(handleKey).toHaveBeenCalledOnce()
    expect(screen.queryByRole("tooltip")).toBeNull()
  })

  it("keeps many tiny fractional segments and labels linked without duplicate IDs", () => {
    const parts = Array.from({ length: 90 }, () => ({ label: "A".repeat(200), value: 0.001 }))
    const { container } = render(<ContextMeter max={0.1} segments={parts} />)
    const buttons = screen.getAllByRole("button")
    expect(new Set(buttons.map((button) => button.id)).size).toBe(91)
    const lastLabel = container.querySelector("label:last-child")
    expect(lastLabel).toHaveAttribute("for", buttons[89].id)
    expect(lastLabel).toHaveTextContent(/0\.001$/)
    fireEvent.pointerEnter(lastLabel!)
    expect(screen.getByRole("tooltip")).toHaveTextContent("0.001")
    expect(buttons[89]).toHaveAttribute("aria-describedby", screen.getByRole("tooltip").id)
  })
})

it("retains pinned inspection over locale and translated label changes, and preserves caller labels", () => {
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <ContextMeter label="Custom" max={100} segments={[{ id: "chat", label: "Chat", value: 30 }]} />
    </LimoLocaleProvider>,
  )
  const segment = screen.getByRole("button", { name: "Chat, 30, 30%" })
  fireEvent.click(segment)
  expect(segment).toHaveAttribute("aria-pressed", "true")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ContextMeter label="Custom" max={100} segments={[{ id: "chat", label: "对话", value: 30 }]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("meter", { name: "Custom" })).toHaveAttribute(
    "aria-valuetext",
    "已用 30，总量 100",
  )
  expect(screen.getByRole("button", { name: "对话，30，30%" })).toBe(segment)
  expect(segment).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("button", { name: "剩余，70，70%" })).toBeVisible()
  expect(screen.getByRole("tooltip", { name: "占总量 100" })).toHaveTextContent("对话")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ContextMeter max={100} segments={[{ id: "chat", label: "对话", value: 30 }]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("meter", { name: "上下文" })).toBeVisible()
  expect(segment).toHaveAttribute("aria-pressed", "true")
})
