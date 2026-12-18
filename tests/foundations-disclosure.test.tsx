import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { AlertDialog, Collapsible, ContextMenu, Menubar } from "../src/foundations/disclosure"

it("focuses cancel for destructive confirmation and restores the trigger", async () => {
  const confirmed = vi.fn()
  const user = userEvent.setup()
  render(
    <AlertDialog
      trigger={<button>Delete</button>}
      title="Delete folder?"
      description="This is permanent."
      onConfirm={confirmed}
    >
      There are two files.
    </AlertDialog>,
  )
  const trigger = screen.getByRole("button", { name: "Delete" })
  await user.click(trigger)
  expect(await screen.findByRole("alertdialog", { name: "Delete folder?" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus()
  await user.keyboard("{Escape}")
  expect(trigger).toHaveFocus()
  expect(confirmed).not.toHaveBeenCalled()
  await user.click(trigger)
  await user.click(screen.getByRole("button", { name: "Confirm" }))
  expect(confirmed).toHaveBeenCalledOnce()
})

it("expands controlled disclosure and supports menu actions", async () => {
  const changed = vi.fn()
  const select = vi.fn()
  const user = userEvent.setup()
  render(
    <>
      <Collapsible label="Details" onOpenChange={changed}>
        Technical details
      </Collapsible>
      <ContextMenu items={[{ id: "copy", label: "Copy" }]} onSelect={select}>
        <button>Asset</button>
      </ContextMenu>
      <Menubar
        label="Editor"
        menus={[{ id: "file", label: "File", items: [{ id: "save", label: "Save" }] }]}
        onSelect={select}
      />
    </>,
  )
  const disclosure = screen.getByRole("button", { name: "Details" })
  expect(disclosure).toHaveAttribute("aria-expanded", "false")
  await user.click(disclosure)
  expect(changed).toHaveBeenCalledWith(true)
  expect(screen.getByText("Technical details")).toBeVisible()
  await user.pointer({ target: screen.getByRole("button", { name: "Asset" }), keys: "[MouseRight]" })
  await user.click(await screen.findByRole("menuitem", { name: "Copy" }))
  await user.click(screen.getByRole("menuitem", { name: "File" }))
  await user.click(await screen.findByRole("menuitem", { name: "Save" }))
  expect(select.mock.calls).toEqual([["copy"], ["save"]])
})
