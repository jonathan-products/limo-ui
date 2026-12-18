import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { DropdownMenu, Select } from "../src/index.js"

const items = [
  { id: "edit", label: "Edit" },
  { id: "copy", label: "Copy" },
]

it.each(["menu", "listbox"] as const)(
  "opens a %s instantly by keyboard and animates the next pointer open",
  async (kind) => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      kind === "menu" ? (
        <DropdownMenu trigger={<button>Actions</button>} items={items} onOpenChange={change} />
      ) : (
        <Select
          aria-label="Actions"
          options={items.map(({ id, label }) => ({ value: id, label }))}
          onOpenChange={change}
        />
      ),
    )
    const trigger = screen.getByRole(kind === "menu" ? "button" : "combobox", { name: "Actions" })
    await user.tab()
    expect(trigger).toHaveFocus()
    await user.keyboard("{Enter}")
    const popup = await screen.findByRole(kind)
    expect(popup.closest("[data-limo-instant]")).not.toBeNull()
    expect(trigger).toHaveAttribute("data-popup-open")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger).toHaveFocus())
    await user.click(trigger)
    const reopened = await screen.findByRole(kind)
    expect(reopened.closest("[data-limo-instant]")).toBeNull()
    expect(within(reopened).getByText("Copy")).toBeVisible()
    expect(change.mock.calls).toEqual([[true], [false], [true]])
  },
)
