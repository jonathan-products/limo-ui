import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { DataGrid } from "../src/applications/data"

type Row = { id: string; title: string; children?: readonly Row[] }
const rows: readonly Row[] = [
  {
    id: "m",
    title: "Motion",
    children: [
      { id: "t", title: "Transitions" },
      { id: "f", title: "Focus" },
    ],
  },
  { id: "b", title: "Base" },
]
const columns = [
  { id: "title", label: "Title", value: (row: Row) => row.title, sortable: true, filterable: true },
]
const grid = { label: "Projects", columns, rows, getChildren: (row: Row) => row.children, selectable: true }

it("sorts siblings, keeps hidden selections and navigates between child and parent", async () => {
  const user = userEvent.setup()
  render(<DataGrid {...grid} />)
  expect(screen.getByRole("treegrid")).toBeVisible()
  const parent = screen.getByRole("gridcell", { name: "Motion" })
  act(() => parent.focus())
  await user.keyboard("{ArrowRight}{ArrowDown} ")
  expect(screen.getByRole("row", { name: /Transitions/ })).toHaveAttribute("aria-selected", "true")
  await user.keyboard("{ArrowLeft}")
  expect(parent).toHaveFocus()
  await user.keyboard("{ArrowLeft}")
  expect(screen.queryByText("Transitions")).toBeNull()
  await user.click(screen.getByRole("button", { name: "Title" }))
  await user.click(screen.getByRole("button", { name: "Expand Motion" }))
  const ordered = screen.getAllByRole("row")
  expect(ordered[1]).toHaveTextContent("Base")
  expect(ordered[3]).toHaveTextContent("Focus")
  expect(ordered[4]).toHaveAttribute("aria-level", "2")
  expect(ordered[4]).toHaveAttribute("aria-selected", "true")
})

it("offers expansion to a host and reveals matching descendants through a filter without changing the sort", async () => {
  const user = userEvent.setup()
  const expand = vi.fn()
  render(<DataGrid {...grid} expandedIds={[]} onExpandedChange={expand} />)
  await user.click(screen.getByRole("button", { name: "Expand Motion" }))
  expect(expand).toHaveBeenCalledWith(["m"])
  expect(screen.queryByText("Transitions")).toBeNull()
  const filter = screen.getByRole("button", { name: "Filter Title" })
  await user.click(filter)
  await user.type(within(screen.getByRole("dialog")).getByRole("textbox"), "foc{Enter}")
  expect(screen.getByText("Focus")).toBeVisible()
  expect(screen.getByText("Motion")).toBeVisible()
  expect(screen.queryByText("Base")).toBeNull()
  expect(screen.getAllByRole("columnheader")[1]).not.toHaveAttribute("aria-sort")
  await user.click(filter)
  await user.click(screen.getByRole("button", { name: "Clear filter" }))
  expect(screen.getByText("Base")).toBeVisible()
  expect(screen.queryByText("Focus")).toBeNull()
})

it("respects a controlled filter and restores the committed query after Escape", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<DataGrid {...grid} filters={{ title: "not found" }} onFiltersChange={change} />)
  expect(screen.getByText("No rows")).toBeVisible()
  const filter = screen.getByRole("button", { name: "Filter Title" })
  await user.click(filter)
  await user.clear(screen.getByRole("textbox"))
  await user.keyboard("{Escape}")
  expect(change).not.toHaveBeenCalled()
  await user.click(filter)
  expect(screen.getByRole("textbox")).toHaveValue("not found")
  await user.click(screen.getByRole("button", { name: "Clear filter" }))
  expect(change).toHaveBeenCalledWith({})
  expect(screen.getByText("No rows")).toBeVisible()
})

it("selects only visible rows, leaves hidden choices alone and exposes the active query", async () => {
  const user = userEvent.setup()
  render(<DataGrid {...grid} defaultSelectedIds={["t"]} defaultFilters={{ title: "base" }} />)
  const all = screen.getByRole("checkbox", { name: "Select visible rows" })
  await user.click(all)
  expect(all).toBeChecked()
  await user.click(screen.getByRole("button", { name: "Clear filter Title · base" }))
  expect(all).toBePartiallyChecked()
  await user.click(screen.getByRole("button", { name: "Expand Motion" }))
  expect(screen.getByRole("checkbox", { name: "Select Transitions" })).toBeChecked()
  await user.click(all)
  expect(screen.getByRole("checkbox", { name: "Select Focus" })).toBeChecked()
  await user.click(all)
  expect(screen.getByRole("checkbox", { name: "Select Base" })).not.toBeChecked()
})

it("keeps the mixed mark when a controlled host declines select all", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  render(<DataGrid {...grid} selectedIds={["b"]} onSelectionChange={select} />)
  const all = screen.getByRole("checkbox", { name: "Select visible rows" })
  expect(all).toBePartiallyChecked()
  await user.click(all)
  expect(select).toHaveBeenCalledWith(["b", "m"])
  expect(all).toBePartiallyChecked()
})

it("restores a visible ancestor on external collapse without stealing focus from a neighbor", () => {
  const view = (open: boolean) => (
    <>
      <button>Other</button>
      <DataGrid {...grid} expandedIds={open ? ["m"] : []} />
    </>
  )
  const { rerender } = render(view(true))
  const child = () => screen.getByRole("gridcell", { name: "Transitions" })
  act(() => child().focus())
  rerender(view(false))
  expect(screen.getByRole("gridcell", { name: "Motion" })).toHaveFocus()
  rerender(view(true))
  act(() => child().focus())
  const other = screen.getByRole("button", { name: "Other" })
  act(() => other.focus())
  rerender(view(false))
  expect(other).toHaveFocus()
})

it("keeps focus and the same editor when the host switches between flat and nested rows", async () => {
  const user = userEvent.setup()
  const editable = columns.map((column) => ({
    ...column,
    render: (row: Row) => <input aria-label={row.title} />,
  }))
  const { rerender } = render(<DataGrid {...grid} columns={editable} getChildren={undefined} />)
  const draft = screen.getByRole("textbox", { name: "Motion" })
  await user.type(draft, "keep this draft")
  rerender(<DataGrid {...grid} columns={editable} />)
  expect(screen.getByRole("textbox", { name: "Motion" })).toBe(draft)
  expect(draft).toHaveFocus()
  expect(draft).toHaveValue("keep this draft")
})
