import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { PowerSearch } from "../src/applications/PowerSearch"
import type { FilterRule } from "../src/applications/data-views"
import { LimoLocaleProvider } from "../src/locale"

const people = [
  { value: "sj", label: "Sofía Jones" },
  { value: "jc", label: "Jane Chen" },
]
const fields = [
  { id: "owner", label: "Owner", options: people },
  { id: "status", label: "Status", options: [{ value: "open", label: "Open" }] },
  { id: "title", label: "Title" },
]
const base = { label: "Find work", fields }
const owner: FilterRule = { field: "owner", operator: "equals", value: "sj" }
const open: FilterRule = { field: "status", operator: "equals", value: "open" }
const term: FilterRule = { field: "title", operator: "contains", value: "spec" }
const search = () => screen.getByRole("combobox", { name: "Find work" })
const button = (name: string) => screen.getByRole("button", { name })
const option = (name: string) => screen.getByRole("option", { name })

describe("PowerSearch", () => {
  it("matches a complete condition by the displayed name, ignores composition and preserves a host veto", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const { rerender } = render(<PowerSearch {...base} value={[]} onValueChange={change} />)
    await user.type(search(), "sofia")
    expect(option("Owner is Sofía Jones")).toHaveAttribute("aria-selected", "true")
    fireEvent.keyDown(search(), { key: "Enter", isComposing: true })
    expect(change).not.toHaveBeenCalled()
    await user.keyboard("{Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith([owner])
    expect(screen.queryByRole("button", { name: /Edit/ })).toBeNull()
    rerender(<PowerSearch {...base} value={[owner]} onValueChange={change} />)
    expect(button("Edit Owner is Sofía Jones")).toBeVisible()
    await user.keyboard("sofia")
    expect(screen.queryByRole("option", { name: "Owner is Sofía Jones" })).toBeNull()
  })

  it("builds rules in order using keyboard, pointer, and a free-text field", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<PowerSearch {...base} onValueChange={change} />)
    await user.click(search())
    await user.keyboard("{ArrowUp}")
    expect(option("Title")).toHaveAttribute("aria-selected", "true")
    await user.keyboard("{ArrowDown}{Enter}")
    await user.click(option("is not"))
    await user.click(option("Jane Chen"))
    const other = { field: "owner", operator: "not-equals", value: "jc" }
    expect(change).toHaveBeenCalledExactlyOnceWith([other])
    expect(search()).toHaveFocus()
    await user.type(search(), "spec{Enter}")
    expect(change).toHaveBeenLastCalledWith([other, term])
    await user.click(button("Remove Owner is not Jane Chen"))
    expect(change).toHaveBeenLastCalledWith([term])
    expect(search()).toHaveFocus()
    await user.click(button("Clear all filters"))
    expect(change).toHaveBeenLastCalledWith([])
    expect(search()).toHaveFocus()
  })

  it("cancels an intermediate edit on Escape and commits only that token when resumed", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <PowerSearch {...base} defaultValue={Object.freeze([open, owner, term])} onValueChange={change} />,
    )
    const edit = button("Edit Owner is Sofía Jones")
    await user.click(edit)
    await user.keyboard("zzz")
    expect(screen.getByRole("status")).toHaveTextContent("No matches")
    await user.keyboard("{Enter}{Escape}")
    expect(edit).toHaveFocus()
    expect(change).not.toHaveBeenCalled()
    await user.keyboard("{Enter}jane{Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith([open, { ...owner, value: "jc" }, term])
    expect(search()).toHaveFocus()
    await user.keyboard("{Backspace}")
    expect(search()).toHaveValue("spec")
    await user.keyboard("{Escape}")
    expect(button("Edit Title contains spec")).toHaveFocus()
  })

  it("restores the edited token when Escape is pressed on either adjacent control", async () => {
    const user = userEvent.setup()
    render(<PowerSearch {...base} defaultValue={[owner]} />)
    const edit = button("Edit Owner is Sofía Jones")
    for (const shift of [false, true]) {
      await user.click(edit)
      await user.tab({ shift })
      expect(button(shift ? "Previous step" : "Cancel filter")).toHaveFocus()
      await user.keyboard("{Escape}")
      expect(edit).toHaveFocus()
      expect(screen.queryByRole("button", { name: "Cancel filter" })).toBeNull()
    }
  })

  it("retains draft input on translation and cancels edits if a host replaces the target", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (rules: FilterRule[], zh = false) => (
      <LimoLocaleProvider locale={zh ? "zh-CN" : "en"}>
        <PowerSearch {...base} value={rules} onValueChange={change} />
      </LimoLocaleProvider>
    )
    const { rerender } = render(view([owner, term]))
    await user.click(button("Edit Owner is Sofía Jones"))
    await user.keyboard("ja")
    rerender(view([owner, term], true))
    expect(search()).toHaveValue("ja")
    expect(option("Jane Chen")).toBeVisible()
    rerender(view([open, term], true))
    expect(search()).toHaveAttribute("aria-expanded", "false")
    expect(search()).toHaveValue("")
    expect(change).not.toHaveBeenCalled()
  })

  it("navigates back from a closed vocabulary without treating an empty list as free text", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <PowerSearch
        {...base}
        fields={[{ id: "tag", label: "Tag", options: [] }, ...fields]}
        onValueChange={change}
      />,
    )
    await user.tab()
    expect(search()).toHaveFocus()
    await user.keyboard("{Enter}{Enter}{Enter}anything{Enter}")
    expect(screen.getByRole("status")).toHaveTextContent("No matches")
    expect(search()).toHaveAccessibleDescription("Tag is")
    expect(change).not.toHaveBeenCalled()
    await user.click(button("Previous step"))
    expect(search()).toHaveAccessibleDescription("Tag")
    await user.keyboard("{Backspace}title{Enter}{Enter}  brief  {Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith([{ ...term, value: "brief" }])
    await user.click(button("Edit Title contains brief"))
    await user.click(button("Cancel filter"))
    expect(button("Edit Title contains brief")).toHaveFocus()
    expect(change).toHaveBeenCalledTimes(1)
  })

  it("keeps a disabled search inert and allows unknown filters to be removed", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<PowerSearch {...base} fields={[]} defaultValue={[term]} disabled />)
    expect(search()).toBeDisabled()
    expect(button("Clear all filters")).toBeDisabled()
    rerender(<PowerSearch {...base} fields={[]} />)
    await user.click(button("Clear all filters"))
    await user.click(search())
    expect(screen.getByRole("status")).toHaveTextContent("No filters available")
    await user.tab()
    expect(screen.queryByRole("listbox")).toBeNull()
  })
})

it("dismisses suggestions without discarding a new query or submitting it", async () => {
  const user = userEvent.setup()
  const changed = vi.fn()
  render(<PowerSearch {...base} defaultValue={[owner]} onValueChange={changed} />)
  const input = screen.getByRole<HTMLInputElement>("combobox")
  await user.type(input, "stat")
  input.setSelectionRange(1, 3)
  await user.keyboard("{Escape}")
  expect(input).toHaveValue("stat")
  expect(input).toHaveFocus()
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3])
  expect(input).toHaveAttribute("aria-expanded", "false")
  expect(input).not.toHaveAttribute("aria-activedescendant")
  await user.tab()
  await user.click(input)
  expect(input).toHaveValue("stat")
  await user.keyboard("{Enter}{Enter}")
  await user.type(input, "op")
  await user.keyboard("{Escape}")
  expect(input).toHaveValue("op")
  expect(changed).not.toHaveBeenCalled()
  await user.keyboard("{ArrowDown}{Enter}")
  expect(changed).toHaveBeenCalledWith([owner, open])
})
