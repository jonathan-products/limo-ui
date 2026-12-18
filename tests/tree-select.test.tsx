import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TreeSelect, type TreeViewItem } from "@limo-ui/react"

const items = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "design-reports", label: "Reports" },
      { id: "archive", label: "Archive", children: [{ id: "june", label: "June sheets" }] },
    ],
  },
  { id: "ops", label: "Operations", children: [{ id: "ops-reports", label: "Reports" }] },
] as const satisfies readonly TreeViewItem[]

const trigger = (value = "Choose an item") => screen.getByRole("button", { name: `Destination ${value}` })
const popup = () => screen.getByRole("dialog", { name: "Destination" })
const search = () => within(popup()).getByRole("searchbox", { name: "Search items" })
const tree = () => within(popup()).getByRole("tree", { name: "Destination" })
const row = (name: string, branch = tree()) =>
  within(branch).getByText(name, { exact: true }).closest<HTMLElement>('[role="treeitem"]')!

describe("TreeSelect", () => {
  it("retains matching ancestors and commits a leaf by keyboard without leaking search text", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Workspace settings">
        <TreeSelect label="Destination" items={items} name="destination" onValueChange={change} />
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form")
    expect(new FormData(form).has("destination")).toBe(false)
    await user.tab()
    expect(trigger()).toHaveFocus()
    await user.keyboard("{Enter}")
    await waitFor(() => expect(search()).toHaveFocus())
    await user.type(search(), "JUNE")
    expect(row("Design")).toHaveAttribute("aria-expanded", "true")
    expect(row("Archive")).toHaveAttribute("aria-expanded", "true")
    expect(row("June sheets")).toHaveAttribute("aria-level", "3")
    expect(within(tree()).queryByText("Operations")).toBeNull()
    expect(new FormData(form).has("destination")).toBe(false)
    await user.tab()
    expect(tree()).toHaveFocus()
    await user.keyboard("{End}{Enter}")
    await waitFor(() => expect(trigger("June sheets")).toHaveFocus())
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(change).toHaveBeenCalledExactlyOnceWith("june")
    expect(new FormData(form).getAll("destination")).toEqual(["june"])

    await user.keyboard("{Enter}")
    expect(search()).toHaveValue("")
    expect(row("June sheets")).toHaveAttribute("aria-selected", "true")
    await user.tab()
    expect(tree()).toHaveAttribute("aria-activedescendant", row("June sheets").id)
    await user.keyboard("{Enter}")
    await waitFor(() => expect(trigger("June sheets")).toHaveFocus())
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(change).toHaveBeenCalledOnce()
  })

  it("keeps one controlled ID even with duplicate labels and leaves application updates to the caller", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (value: string | null) => (
      <TreeSelect label="Destination" items={items} value={value} onValueChange={change} />
    )
    const { rerender } = render(view("design-reports"))
    await user.click(trigger("Reports"))
    await user.type(search(), "Reports")
    const ops = row("Operations")
    const option = within(ops).getByRole("treeitem", { name: "Reports" })
    await user.click(within(option).getByText("Reports", { exact: true }))
    expect(change).toHaveBeenCalledExactlyOnceWith("ops-reports")
    await user.click(trigger("Reports"))
    expect(row("Reports")).toHaveAttribute("aria-selected", "true")
    expect(row("Operations")).toHaveAttribute("aria-expanded", "false")
    await user.keyboard("{Escape}")
    rerender(view("ops-reports"))
    await user.click(trigger("Reports"))
    expect(row("Operations")).toHaveAttribute("aria-expanded", "true")
    expect(row("Reports", row("Operations"))).toHaveAttribute("aria-selected", "true")
    expect(row("Reports", row("Design"))).toHaveAttribute("aria-selected", "false")
    rerender(view(null))
    expect(trigger()).toBeInTheDocument()
  })

  it("preserves browsing expansion through a query and reports empty searches", async () => {
    const user = userEvent.setup()
    render(<TreeSelect label="Destination" items={items} />)
    await user.click(trigger())
    await waitFor(() => expect(search()).toHaveFocus())
    await user.tab()
    expect(tree()).toHaveFocus()
    await user.keyboard("{ArrowRight}")
    expect(row("Design")).toHaveAttribute("aria-expanded", "true")
    await user.tab({ shift: true })
    expect(search()).toHaveFocus()
    await user.type(search(), "not here")
    expect(within(popup()).getByRole("status")).toHaveTextContent("No matching items")
    expect(within(popup()).queryByRole("tree")).toBeNull()
    await user.clear(search())
    expect(row("Design")).toHaveAttribute("aria-expanded", "true")
    expect(row("Operations")).toHaveAttribute("aria-expanded", "false")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger()).toHaveFocus())
  })

  it.each([undefined, "ops"])(
    "restores the default form value %s and honors cancellation",
    async (defaultValue) => {
      const user = userEvent.setup()
      const change = vi.fn()
      let cancelReset = true
      render(
        <form aria-label="Workspace settings" onReset={(event) => cancelReset && event.preventDefault()}>
          <TreeSelect
            label="Destination"
            items={items}
            name="destination"
            defaultValue={defaultValue}
            onValueChange={change}
          />
          <button type="reset">Reset settings</button>
        </form>,
      )
      const form = screen.getByRole<HTMLFormElement>("form")
      const reset = screen.getByRole("button", { name: "Reset settings" })
      await user.click(trigger(defaultValue ? "Operations" : undefined))
      await user.click(within(tree()).getByText("Design"))
      expect(new FormData(form).get("destination")).toBe("design")

      await user.click(reset)
      expect(trigger("Design")).toBeInTheDocument()
      expect(new FormData(form).get("destination")).toBe("design")

      cancelReset = false
      await user.click(reset)
      await waitFor(() => expect(trigger(defaultValue ? "Operations" : undefined)).toBeInTheDocument())
      expect(new FormData(form).get("destination")).toBe(defaultValue ?? null)
      expect(change).toHaveBeenCalledExactlyOnceWith("design")
    },
  )

  it("leaves a controlled form value unchanged on reset", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Workspace settings">
        <TreeSelect
          label="Destination"
          items={items}
          name="destination"
          value="design"
          defaultValue="ops"
          onValueChange={change}
        />
        <button type="reset">Reset settings</button>
      </form>,
    )
    await user.click(screen.getByRole("button", { name: "Reset settings" }))
    expect(trigger("Design")).toBeInTheDocument()
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("destination")).toBe("design")
    expect(change).not.toHaveBeenCalled()
  })

  it("drops unavailable values from display and form while honoring empty states and disabled controls", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (data: readonly TreeViewItem[], disabled = false) => (
      <form aria-label="Workspace settings">
        <TreeSelect
          label="Destination"
          name="destination"
          items={data}
          defaultValue="june"
          disabled={disabled}
          messages={{ searchLabel: "Find a destination", noItems: "Nothing to choose" }}
          onValueChange={change}
        />
      </form>
    )
    const { rerender } = render(view(items))
    const form = screen.getByRole<HTMLFormElement>("form")
    expect(trigger("June sheets")).toBeInTheDocument()
    expect(new FormData(form).get("destination")).toBe("june")
    rerender(view([]))
    expect(trigger()).toBeInTheDocument()
    expect(new FormData(form).has("destination")).toBe(false)
    await user.click(trigger())
    expect(within(popup()).getByRole("searchbox", { name: "Find a destination" })).toBeInTheDocument()
    expect(within(popup()).getByRole("status")).toHaveTextContent("Nothing to choose")
    rerender(view(items, true))
    expect(trigger("June sheets")).toBeDisabled()
    expect(new FormData(form).has("destination")).toBe(false)
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(change).not.toHaveBeenCalled()
  })
})
