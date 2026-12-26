import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import { OverflowList } from "../src/controls/OverflowList"
import { LimoLocaleProvider } from "../src/locale"

const items = [
  { id: "pin", label: "Pin", icon: <svg data-testid="pin-icon" /> },
  { id: "share", label: "Share", disabled: true },
  { id: "move", label: "Move" },
  { id: "star", label: "Star" },
]
const props = { "aria-label": "Actions", items, onSelect: vi.fn() }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

// Four 60 px actions, 8 px gaps and a 44 px count. Exercise the exact fit boundaries.
function layout(initialWidth: number) {
  let width = initialWidth
  let measure: () => void = () => {}
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe(node: Element) {
        if (node.classList.contains("limo-overflow-probes")) measure = this.callback
      }
      disconnect() {}
      unobserve() {}
    },
  )
  const rect = HTMLElement.prototype.getBoundingClientRect
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("limo-overflow-probes")) return new DOMRect(0, 0, width, 36)
    if (!this.parentElement?.classList.contains("limo-overflow-probes")) return rect.call(this)
    if (this.classList.contains("limo-overflow-gap")) return new DOMRect(0, 0, 8, 36)
    const size = this.textContent?.startsWith("+") ? 44 : this.textContent === "Long" ? 120 : 60
    return new DOMRect(0, 0, size, 36)
  })
  return (next: number) =>
    act(() => {
      width = next
      measure()
    })
}

it("keeps each action available once without script, an observer, or a measured width", async () => {
  expect(renderToString(<OverflowList {...props} />).match(/<button\b/g)).toHaveLength(items.length)
  vi.stubGlobal("ResizeObserver", undefined)
  const { rerender } = render(<OverflowList {...props} />)
  expect(screen.getAllByRole("button")).toHaveLength(items.length)
  expect(screen.getByRole("button", { name: "Share" })).toBeDisabled()
  await userEvent.click(screen.getByRole("button", { name: "Pin" }))
  expect(props.onSelect).toHaveBeenCalledExactlyOnceWith("pin")
  rerender(<OverflowList {...props} items={[]} />)
  expect(screen.queryByRole("group")).toBeNull()
})

it("reserves the count only when needed, including all-hidden and restored-from-hidden layouts", () => {
  const resize = layout(0)
  render(<OverflowList {...props} />)
  expect(screen.getAllByRole("button")).toHaveLength(4)
  resize(264)
  expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull()
  resize(263.5)
  expect(screen.getByRole("button", { name: "More actions (+1)" })).toBeVisible()
  resize(112)
  expect(screen.getByRole("button", { name: "Pin" })).toBeVisible()
  expect(screen.getByRole("button", { name: "More actions (+3)" })).toBeVisible()
  resize(111.5)
  expect(screen.getByRole("button")).toHaveAccessibleName("More actions (+4)")
  resize(264)
  expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull()
  expect(screen.getAllByTestId("pin-icon")).toHaveLength(1)
})

it("keeps the menu keyboard accessible, honors disabled actions and emits one selected id", async () => {
  layout(112)
  const user = userEvent.setup()
  render(<OverflowList {...props} />)
  const more = screen.getByRole("button", { name: "More actions (+3)" })
  more.focus()
  await user.keyboard("{ArrowDown}")
  const menu = await screen.findByRole("menu")
  expect(within(menu).getAllByRole("menuitem")).toHaveLength(3)
  expect(within(menu).getByRole("menuitem", { name: "Share" })).toHaveAttribute("aria-disabled", "true")
  await user.keyboard("{Escape}")
  await waitFor(() => expect(more).toHaveFocus())
  await user.click(more)
  await user.click(await screen.findByRole("menuitem", { name: "Move" }))
  expect(props.onSelect).toHaveBeenCalledExactlyOnceWith("move")
  await waitFor(() => expect(more).toHaveFocus())
})

it("hands focus between a folded action and its menu, leaving unrelated focus intact", async () => {
  const resize = layout(300)
  render(
    <>
      <OverflowList {...props} />
      <button>Elsewhere</button>
    </>,
  )
  screen.getByRole("button", { name: "Move" }).focus()
  resize(112)
  const more = screen.getByRole("button", { name: /More actions/ })
  expect(more).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await waitFor(() => expect(screen.getByRole("menuitem", { name: "Move" })).toHaveFocus())
  await userEvent.keyboard("{End}")
  await waitFor(() => expect(screen.getByRole("menuitem", { name: "Star" })).toHaveFocus())
  resize(300)
  await waitFor(() => expect(screen.getByRole("button", { name: "Star" })).toHaveFocus())
  expect(screen.queryByRole("menu")).toBeNull()
  const elsewhere = screen.getByRole("button", { name: "Elsewhere" })
  elsewhere.focus()
  resize(90)
  expect(elsewhere).toHaveFocus()
})

it("remeasures changed labels and resolves overflow names in the active locale", () => {
  layout(112)
  const renderList = (label: string) => (
    <LimoLocaleProvider locale="zh-CN">
      <OverflowList {...props} items={[{ ...items[0], label }, ...items.slice(1)]} />
    </LimoLocaleProvider>
  )
  const { rerender } = render(renderList("Pin"))
  expect(screen.getByRole("button", { name: "更多操作 (+3)" })).toBeVisible()
  rerender(renderList("Long"))
  expect(screen.getByRole("button")).toHaveAccessibleName("更多操作 (+4)")
})

it("keeps actions that arrive after an empty render inline without ResizeObserver", () => {
  vi.stubGlobal("ResizeObserver", undefined)
  const { rerender } = render(<OverflowList {...props} items={[]} />)
  rerender(<OverflowList {...props} items={items.slice(0, 1)} />)
  expect(screen.getByRole("button")).toHaveAccessibleName("Pin")
  rerender(<OverflowList {...props} />)
  expect(screen.getAllByRole("button")).toHaveLength(4)
})

it("uses the current translation and visible partition when a menu item stays folded during resize", async () => {
  const resize = layout(90)
  const { rerender } = render(
    <div dir="rtl">
      <OverflowList {...props} items={[]} />
    </div>,
  )
  const selectAgain = vi.fn()
  const extended = items.map((item) => ({ ...item, onSelect: selectAgain }))
  rerender(
    <div dir="rtl">
      <OverflowList {...props} items={extended} getMoreLabel={(n) => `Extra (${n})`} />
    </div>,
  )
  const trigger = screen.getByRole("button", { name: "Extra (4)" })
  trigger.focus()
  await userEvent.keyboard("{ArrowDown}")
  const menu = await screen.findByRole("menu")
  expect(menu).toHaveStyle({ direction: "rtl" })
  await waitFor(() => expect(screen.getByRole("menuitem", { name: "Pin" })).toHaveFocus())
  await userEvent.keyboard("{End}")
  await waitFor(() => expect(screen.getByRole("menuitem", { name: "Star" })).toHaveFocus())
  resize(112)
  const less = screen.getByRole("button", { name: "Extra (3)" })
  expect(less).toHaveFocus()
  expect(screen.queryByRole("menu")).toBeNull()
  await userEvent.click(less)
  await userEvent.click(await screen.findByRole("menuitem", { name: "Star" }))
  expect(props.onSelect).toHaveBeenCalledExactlyOnceWith("star")
  expect(selectAgain).not.toHaveBeenCalled()
})

it("remembers a folded action across a direct resize round-trip and a reorder, until removed or blurred", () => {
  const resize = layout(300)
  const actions = [items[0], items[2], items[3], { id: "archive", label: "Archive" }]
  const renderRow = (next = actions) => (
    <>
      <OverflowList {...props} items={next} />
      <button>Outside</button>
    </>
  )
  const { rerender } = render(renderRow())
  const archive = () => screen.getByRole("button", { name: "Archive" })
  const more = () => screen.getByRole("button", { name: /More actions/ })
  archive().focus()
  resize(112)
  expect(more()).toHaveFocus()
  resize(300)
  expect(archive()).toHaveFocus()
  resize(112)
  rerender(renderRow([actions[0], actions[1], actions[3], actions[2]]))
  resize(180)
  expect(more()).toHaveFocus()
  resize(300)
  expect(archive()).toHaveFocus()
  resize(112)
  rerender(renderRow(actions.slice(0, 3)))
  expect(more()).toHaveFocus()
  rerender(renderRow())
  resize(300)
  expect(screen.getByRole("button", { name: "Move" })).toHaveFocus()
  archive().focus()
  resize(112)
  const outside = screen.getByRole("button", { name: "Outside" })
  outside.focus()
  resize(300)
  expect(outside).toHaveFocus()
})
