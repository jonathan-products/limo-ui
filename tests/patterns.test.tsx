import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { it, expect, vi } from "vitest"
import { ImageCompare, TeamAccess } from "../src/patterns/index.js"

it("controls an accessible image comparison with controlled and uncontrolled positions", () => {
  const change = vi.fn()
  const props = { before: "before.jpg", after: "after.jpg", alt: "Landscape", onValueChange: change }
  const { rerender } = render(<ImageCompare {...props} />)
  fireEvent.change(screen.getByRole("slider"), { target: { value: "75" } })
  expect(change).toHaveBeenCalledWith(75)
  expect(screen.getByRole("slider")).toHaveValue("75")
  rerender(<ImageCompare {...props} value={130} />)
  expect(screen.getByRole("slider")).toHaveValue("100")
})
it("edits a role with the shared popup, keeping owners fixed", async () => {
  const user = userEvent.setup()
  const change = vi.fn(),
    invite = vi.fn()
  const members = [
    { id: "a", name: "Ava", role: "Owner", readOnly: true },
    { id: "b", name: "Dan", role: "Editor", email: "dan@example.org" },
  ]
  const { rerender } = render(
    <TeamAccess members={members} roles={["Editor", "Viewer"]} onRoleChange={change} onInvite={invite} />,
  )
  expect(screen.getAllByRole("combobox")).toHaveLength(1)
  const role = screen.getByRole("combobox", { name: "Role for Dan" })
  await user.click(role)
  expect(await screen.findByRole("listbox")).toBeVisible()
  await user.click(screen.getByRole("option", { name: "Viewer" }))
  expect(role).toHaveAttribute("aria-expanded", "false")
  expect(change).toHaveBeenCalledWith("b", "Viewer")
  expect(members[1].role).toBe("Editor")
  fireEvent.click(screen.getByRole("button", { name: /Invite/ }))
  expect(invite).toHaveBeenCalledOnce()
  rerender(<TeamAccess members={[]} roles={[]} />)
  expect(screen.getByText("No members yet")).toBeVisible()
})

it("keeps an unlisted current role readable but unavailable for selection", async () => {
  const user = userEvent.setup()
  const member = { id: "a", name: "Alex", role: "Guest" }
  render(<TeamAccess members={[member]} roles={["Editor"]} onRoleChange={vi.fn()} />)
  const trigger = screen.getByRole("combobox", { name: "Role for Alex" })
  expect(trigger).toHaveTextContent("Guest")
  await user.click(trigger)
  expect(await screen.findByRole("option", { name: "Guest" })).toHaveAttribute("aria-disabled", "true")
})
