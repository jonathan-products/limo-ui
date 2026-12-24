import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { LimoLocaleProvider, TreeView, type TreeViewItem } from "@limo-ui/react"

const items = [
  {
    id: "planning",
    label: "Planning",
    children: [
      { id: "goals", label: "Goals" },
      { id: "milestones", label: "Milestones", children: [{ id: "launch", label: "Launch" }] },
    ],
  },
  { id: "delivery", label: "Delivery", children: [{ id: "release", label: "Release" }] },
  { id: "support", label: "Support" },
] as const satisfies readonly TreeViewItem[]

// Chromium's accessibility tree names a branch from its own row. JSDOM's
// name computation includes the child group, so locate the row label here.
const item = (name: string) =>
  screen.getByText(name, { exact: true }).closest<HTMLElement>('[role="treeitem"]')!

function expectActive(name: string) {
  const tree = screen.getByRole("tree", { name: "Project outline" })
  expect(tree).toHaveFocus()
  expect(tree).toHaveAttribute("aria-activedescendant", item(name).id)
}

describe("TreeView", () => {
  it("exposes a named single-select tree with nested groups and levels", async () => {
    const user = userEvent.setup()
    render(<TreeView label="Project outline" items={items} defaultExpandedIds={["planning"]} />)
    const tree = screen.getByRole("tree", { name: "Project outline" })
    expect(item("Planning")).toHaveAttribute("aria-expanded", "true")
    expect(item("Delivery")).toHaveAttribute("aria-expanded", "false")
    expect(item("Support")).not.toHaveAttribute("aria-expanded")
    const group = within(item("Planning")).getByRole("group")
    const goals = within(group).getByRole("treeitem", { name: "Goals" })
    expect(goals).toHaveAttribute("aria-level", "2")
    expect(goals).toHaveAttribute("aria-posinset", "1")
    expect(goals).toHaveAttribute("aria-setsize", "2")
    expect(tree).not.toHaveAttribute("aria-multiselectable", "true")
    await user.tab()
    expectActive("Planning")
  })

  it("keeps focus independent of selection and navigates open branches with the keyboard", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    const expanded = vi.fn()
    render(
      <TreeView
        label="Project outline"
        items={items}
        defaultSelectedId="delivery"
        onSelectedChange={selected}
        onExpandedChange={expanded}
      />,
    )
    await user.tab()
    expectActive("Delivery")
    await user.keyboard("{Home}{ArrowRight}")
    expectActive("Planning")
    expect(item("Planning")).toHaveAttribute("aria-expanded", "true")
    expect(expanded).toHaveBeenCalledExactlyOnceWith(["planning"])
    await user.keyboard("{ArrowRight}")
    expectActive("Goals")
    expect(item("Delivery")).toHaveAttribute("aria-selected", "true")
    expect(selected).not.toHaveBeenCalled()
    await user.keyboard("{Enter}")
    expect(item("Goals")).toHaveAttribute("aria-selected", "true")
    expect(selected).toHaveBeenCalledExactlyOnceWith("goals")
    await user.keyboard("{ArrowDown}")
    expectActive("Milestones")
    await user.keyboard("{ArrowLeft}")
    expectActive("Planning")
    await user.keyboard("{ArrowLeft}{End}")
    expectActive("Support")
    expect(item("Planning")).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("treeitem", { name: "Goals" })).toBeNull()
    await user.keyboard("{ArrowUp}")
    expectActive("Delivery")
  })

  it("supports typeahead, ignores modifier shortcuts, and selects with a pointer", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    render(<TreeView label="Project outline" items={items} onSelectedChange={selected} />)
    await user.tab()
    await user.keyboard("su")
    expectActive("Support")
    await user.keyboard("{Control>}{Home}{/Control}")
    expectActive("Support")
    await user.click(screen.getByText("Delivery"))
    expectActive("Delivery")
    expect(item("Delivery")).toHaveAttribute("aria-selected", "true")
    expect(selected).toHaveBeenCalledExactlyOnceWith("delivery")
    expect(item("Delivery")).toHaveAttribute("aria-expanded", "false")
    await user.click(item("Delivery").querySelector(".limo-tree-disclosure")!)
    expect(item("Delivery")).toHaveAttribute("aria-expanded", "true")
    expect(item("Release")).toHaveAttribute("aria-level", "2")
    expect(selected).toHaveBeenCalledOnce()
  })

  it("signals explicit activation even when a row is already selected", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    const activated = vi.fn()
    render(
      <TreeView
        label="Project outline"
        items={items}
        defaultSelectedId="planning"
        onSelectedChange={selected}
        onItemActivate={activated}
      />,
    )
    await user.tab()
    await user.keyboard("{Enter}")
    await user.click(screen.getByText("Planning"))
    await user.click(item("Planning").querySelector(".limo-tree-disclosure")!)
    expect(selected).not.toHaveBeenCalled()
    expect(activated.mock.calls).toEqual([["planning"], ["planning"]])
    await user.keyboard("{ArrowDown} ")
    expect(selected).toHaveBeenCalledExactlyOnceWith("goals")
    expect(activated).toHaveBeenLastCalledWith("goals")
  })

  it("honors controlled selection and expansion and retains focus as data changes", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    const expanded = vi.fn()
    const { rerender } = render(
      <TreeView
        label="Project outline"
        items={items}
        selectedId="goals"
        expandedIds={["planning"]}
        onSelectedChange={selected}
        onExpandedChange={expanded}
      />,
    )
    await user.tab()
    expectActive("Goals")
    await user.keyboard("{End} ")
    expectActive("Support")
    expect(selected).toHaveBeenCalledExactlyOnceWith("support")
    expect(item("Goals")).toHaveAttribute("aria-selected", "true")
    await user.keyboard("{Home}{ArrowLeft}")
    expect(expanded).toHaveBeenCalledExactlyOnceWith([])
    expect(item("Planning")).toHaveAttribute("aria-expanded", "true")
    await user.keyboard("{ArrowRight}")
    expectActive("Goals")
    rerender(<TreeView label="Project outline" items={items} selectedId="support" expandedIds={[]} />)
    expectActive("Planning")
    expect(item("Support")).toHaveAttribute("aria-selected", "true")
    rerender(<TreeView label="Project outline" items={items.slice(1)} selectedId="support" />)
    expectActive("Support")
    rerender(<TreeView label="Project outline" items={[]} />)
    expect(screen.getByText("No items")).toBeVisible()
    expect(screen.getByRole("group", { name: "Project outline" })).toHaveFocus()
  })

  it("clears stale active descendants and avoids ambiguous IDs", () => {
    const duplicate = [...items, { id: "support", label: "Duplicate" }]
    const { rerender } = render(<TreeView label="Project outline" items={duplicate} />)
    const tree = screen.getByRole("tree")
    expect(screen.queryByRole("treeitem", { name: "Duplicate" })).not.toBeInTheDocument()
    fireEvent.focus(tree)
    fireEvent.keyDown(tree, { key: "End" })
    rerender(<TreeView label="Project outline" items={items.slice(0, 2)} />)
    expect(tree).toHaveAttribute("aria-activedescendant", item("Planning").id)
  })
})

it("localizes empty-tree status without altering caller label", () => {
  const { rerender } = render(<TreeView label="Raw outline" items={[]} />)
  expect(screen.getByRole("status")).toHaveTextContent("No items")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <TreeView label="Raw outline" items={[]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("group", { name: "Raw outline" })).toBeVisible()
  expect(screen.getByRole("status")).toHaveTextContent("暂无项目")
})
