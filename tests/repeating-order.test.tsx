import { useState } from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { RepeatingFields } from "../src/foundations/form"
import { LimoLocaleProvider } from "../src/locale"

const contacts = [{ id: "a" }, { id: 'b["' }, { id: "c" }]
const renderItem = (item: { id: string }) => (
  <input aria-label={item.id} name="email" defaultValue={item.id} />
)
const base = { legend: "Contacts", createItem: () => ({ id: "guest" }), renderItem }
const move = (index: number) => screen.getByRole("button", { name: "Reorder item " + index })

it("previews and cancels by stable id, then commits once without remounting the edited value or losing grip focus", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  function View() {
    const [items, setItems] = useState(contacts)
    return (
      <form>
        <RepeatingFields
          {...base}
          items={items}
          reorderable
          onItemsChange={(next) => {
            change(next)
            setItems(next)
          }}
        />
      </form>
    )
  }
  render(<View />)
  const input = screen.getByRole("textbox", { name: contacts[1].id })
  await user.type(input, "-edited")
  const grip = move(2)
  grip.focus()
  await user.keyboard("{Enter}{ArrowUp}")
  expect(move(1)).toBe(grip)
  expect(grip).toHaveFocus()
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3")
  expect(change).not.toHaveBeenCalled()
  await user.keyboard("{Escape}")
  expect(grip).toHaveFocus()
  expect(move(2)).toBe(grip)
  expect(screen.getByRole("status")).toHaveTextContent(/cancelled/i)
  expect(change).not.toHaveBeenCalled()
  await user.keyboard(" {Home}{End}{ArrowDown}{Enter}")
  expect(change).toHaveBeenCalledExactlyOnceWith([contacts[0], contacts[2], contacts[1]])
  expect(screen.getByRole("status")).toHaveTextContent("3 of 3")
  expect(grip).toHaveFocus()
  expect(move(3)).toBe(grip)
  expect(screen.getAllByRole("textbox")[2]).toBe(input)
  expect(input).toHaveValue('b["-edited')
  expect(Array.from(new FormData(input.closest("form")!).values())).toEqual(["a", "c", 'b["-edited'])
})

it("supports tap-only Chinese moves and cancellation even with a custom grip name", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <LimoLocaleProvider locale="zh-CN">
      <RepeatingFields
        {...base}
        items={contacts}
        reorderable
        reorderLabel={(item) => "移动 " + item.id}
        onItemsChange={change}
      />
    </LimoLocaleProvider>,
  )
  const grip = screen.getByRole("button", { name: "移动 a" })
  await user.click(grip)
  await user.click(screen.getByRole("button", { name: "下移" }))
  expect(screen.getByRole("status")).toHaveTextContent("第 2")
  await user.click(screen.getByRole("button", { name: "取消排序" }))
  expect(change).not.toHaveBeenCalled()
  expect(grip).toHaveFocus()
  await user.click(grip)
  await user.click(screen.getByRole("button", { name: "下移" }))
  await user.click(screen.getByRole("button", { name: "确认排序" }))
  expect(change).toHaveBeenCalledExactlyOnceWith([contacts[1], contacts[0], contacts[2]])
  expect(grip).toHaveFocus()
  expect(moveOrder()).toEqual(contacts.map((item) => item.id))
})

function moveOrder() {
  return screen
    .getAllByRole("listitem")
    .map((row) => within(row).getByRole("textbox").getAttribute("aria-label"))
}

it("keeps the default unadorned and drops obsolete sessions when a host disables or removes a row", () => {
  const change = vi.fn()
  const props = { ...base, items: contacts, onItemsChange: change }
  const { rerender } = render(<RepeatingFields {...props} />)
  expect(screen.queryByRole("button", { name: /Reorder/ })).toBeNull()
  const draft = screen.getByRole("textbox", { name: "a" })
  draft.focus()
  fireEvent.change(draft, { target: { value: "Still editing" } })
  rerender(<RepeatingFields {...props} reorderable />)
  expect(screen.getByRole("textbox", { name: "a" })).toBe(draft)
  expect(draft).toHaveValue("Still editing")
  expect(draft).toHaveFocus()
  fireEvent.click(move(2))
  fireEvent.keyDown(move(2), { key: "ArrowDown" })
  rerender(<RepeatingFields {...props} reorderable disabled />)
  expect(move(1)).toBeDisabled()
  rerender(<RepeatingFields {...props} reorderable />)
  expect(move(2)).toHaveAttribute("aria-pressed", "false")
  fireEvent.click(move(1))
  rerender(<RepeatingFields {...props} reorderable items={contacts.slice(-1)} />)
  expect(move(1)).toBeDisabled()
  expect(change).not.toHaveBeenCalled()
})

it("only commits a primary grip drag on release and drops cancelled or interrupted captures", () => {
  const change = vi.fn()
  render(<RepeatingFields {...base} items={contacts} reorderable onItemsChange={change} />)
  const list = screen.getByRole("list")
  const grip = move(1)
  screen.getAllByRole("listitem").forEach((row, index) => {
    vi.spyOn(row, "getBoundingClientRect").mockReturnValue(new DOMRect(0, index * 60, 200, 60))
  })
  const pointer = { isPrimary: true, button: 0, buttons: 1, pointerId: 11 }
  const start = () => {
    fireEvent.pointerDown(grip, { ...pointer, clientY: 30 })
    fireEvent.pointerMove(list, { ...pointer, clientY: 32 })
    fireEvent.pointerMove(list, { ...pointer, clientY: 148 })
    expect(grip).toBe(move(3))
  }
  start()
  fireEvent.pointerCancel(list, pointer)
  expect(move(1)).toBe(grip)
  start()
  fireEvent.lostPointerCapture(list, pointer)
  expect(grip).toBe(move(1))
  expect(change).not.toHaveBeenCalled()
  start()
  fireEvent.pointerUp(list, pointer)
  expect(change).toHaveBeenCalledExactlyOnceWith([contacts[1], contacts[2], contacts[0]])
})

it("allows keyboard focus to leave an uncommitted preview without submitting or stranding focus", async () => {
  const change = vi.fn()
  render(
    <>
      <RepeatingFields {...base} items={contacts} reorderable onItemsChange={change} />
      <button>Elsewhere</button>
    </>,
  )
  const user = userEvent.setup()
  await user.click(move(1))
  await user.keyboard("{End}")
  await user.click(screen.getByText("Elsewhere"))
  expect(document.activeElement).toBe(screen.getByText("Elsewhere"))
  expect(change).not.toHaveBeenCalled()
  expect(moveOrder()).toEqual(contacts.map((item) => item.id))
})
