import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { TransferList } from "@limo-ui/react"

const options = ["Web A", "Web B", "Search", "Web C", "Media", "Web Locked", "Search team"].map(
  (label) => ({ label, value: label, disabled: label === "Web Locked" }),
)
const initial = ["Web B", "Search", "Web Locked", "Media", "Web A"]
const props = { label: "Reviewers", options, reorderable: true }
const included = () => within(screen.getByRole("group", { name: "Included" }))
const ids = () =>
  included()
    .getAllByRole("checkbox")
    .map((el) => el.getAttribute("value"))

it("prioritizes filtered slots without moving hidden or disabled rows and appends new transfers", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<TransferList {...props} defaultValue={initial} onValueChange={change} />)
  expect(ids()).toEqual(initial)
  const available = within(screen.getByRole("group", { name: "Available" }))
  await user.type(available.getByRole("searchbox"), "Web C")
  await user.type(included().getByRole("searchbox"), "Web")
  const webA = included().getByRole("checkbox", { name: "Web A" })
  await user.click(webA)
  await user.keyboard("{Alt>}{ArrowUp}{/Alt}")
  expect(webA).toHaveFocus()
  expect(webA).toBeChecked()
  const moved = ["Web A", "Search", "Web Locked", "Media", "Web B"]
  expect(change).toHaveBeenCalledExactlyOnceWith(moved)
  expect(screen.getByRole("status")).toHaveTextContent("Web A")
  expect(ids()).toEqual(["Web A", "Web Locked", "Web B"])
  await user.click(available.getByRole("checkbox", { name: "Web C" }))
  await user.click(available.getByRole("button", { name: "Include selected" }))
  expect(change).toHaveBeenLastCalledWith([...moved, "Web C"])
  await user.clear(included().getByRole("searchbox"))
  expect(ids()).toEqual([...moved, "Web C"])
  await user.click(included().getByRole("button", { name: "Remove selected" }))
  expect(ids()).toEqual(["Search", "Web Locked", "Media", "Web B", "Web C"])
})

it("waits for confirmed controlled priority and preserves focus when a step reaches the boundary", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const view = (value: string[]) => <TransferList {...props} value={value} onValueChange={change} />
  const { rerender } = render(view(["Web A", "Web B"]))
  const step = included().getByRole("button", { name: "Move Web B up" })
  const previous = screen.getByRole("status").textContent
  await user.click(step)
  expect(change).toHaveBeenCalledExactlyOnceWith(["Web B", "Web A"])
  expect(ids()).toEqual(["Web A", "Web B"])
  expect(screen.getByRole("status")).toHaveTextContent(previous!)
  expect(screen.getByRole("status")).not.toHaveTextContent("Web B")
  rerender(view(["Web B", "Web A"]))
  expect(step).toHaveFocus()
  expect(step).toHaveAttribute("aria-disabled", "true")
  expect(screen.getByRole("status")).toHaveTextContent("Web B")
  await user.keyboard("{Enter}")
  expect(change).toHaveBeenCalledTimes(1)
})
