import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import {
  BulkActionBar,
  DataGrid,
  DescriptionList,
  FilterBuilder,
  SavedViews,
  Table,
  VirtualList,
} from "../src/applications/data"

const rows = [
  { id: "b", name: "Bea", count: 7 },
  { id: "a", name: "Aku", count: 3 },
]
const columns = [
  { id: "name", label: "Name", value: (row: (typeof rows)[number]) => row.name, sortable: true },
  { id: "count", label: "Count", value: (row: (typeof rows)[number]) => row.count, sortable: true },
]

it("renders semantic headers and an empty message", () => {
  const { rerender } = render(<Table label="Contributors" rows={rows} columns={columns} />)
  const table = screen.getByRole("table", { name: "Contributors" })
  expect(within(table).getByRole("columnheader", { name: "Name" })).toBeVisible()
  expect(within(table).getByRole("cell", { name: "Bea" })).toBeVisible()
  rerender(<Table label="Contributors" rows={[]} columns={columns} emptyMessage="No contributors" />)
  expect(within(table).getByText("No contributors")).toBeVisible()
})

it("sorts, moves focus between grid cells and selects a row with Space", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<DataGrid label="Contributors" rows={rows} columns={columns} onSelectionChange={change} />)
  const grid = screen.getByRole("grid", { name: "Contributors" })
  await user.click(within(grid).getByRole("button", { name: "Name" }))
  const first = within(grid).getByRole("gridcell", { name: "Aku" })
  first.focus()
  await user.keyboard("{ArrowRight}")
  expect(within(grid).getByRole("gridcell", { name: "3" })).toHaveFocus()
  await user.keyboard(" ")
  expect(change).toHaveBeenLastCalledWith(["a"])
  expect(within(grid).getByRole("row", { name: /Aku 3/ })).toHaveAttribute("aria-selected", "true")
  expect(within(grid).getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending")
})

it("virtualizes by scroll position and keeps total size in the list semantics", () => {
  const items = Array.from({ length: 100 }, (_, i) => "Entry " + i)
  render(
    <VirtualList label="Entries" items={items} itemHeight={20} height={100} renderItem={(item) => item} />,
  )
  const list = screen.getByRole("list", { name: "Entries" })
  expect(within(list).getByText("Entry 0")).toHaveAttribute("aria-setsize", "100")
  expect(within(list).queryByText("Entry 80")).toBeNull()
  fireEvent.scroll(list, { target: { scrollTop: 1600 } })
  expect(within(list).getByText("Entry 80")).toHaveAttribute("aria-posinset", "81")
  expect(within(list).queryByText("Entry 0")).toBeNull()
})

it("associates labels and values using a semantic description list", () => {
  const { container } = render(
    <DescriptionList items={[{ id: "plan", term: "Plan", description: "Studio" }]} />,
  )
  expect(container.querySelector("dl > div > dt")).toHaveTextContent("Plan")
  expect(container.querySelector("dl > div > dd")).toHaveTextContent("Studio")
})

it("adds, edits and removes filters without mutating the supplied value", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const initial = [{ field: "team", operator: "contains" as const, value: "Design" }]
  render(
    <FilterBuilder
      legend="Filters"
      fields={[{ id: "team", label: "Team" }]}
      defaultValue={initial}
      onValueChange={change}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Add filter" }))
  await user.type(screen.getByRole("textbox", { name: "Filter 2 value" }), "Research")
  expect(change.mock.lastCall?.[0]).toMatchObject([initial[0], { value: "Research" }])
  await user.click(screen.getByRole("button", { name: "Remove filter 1" }))
  expect(change.mock.lastCall?.[0]).toMatchObject([{ value: "Research" }])
  expect(initial).toEqual([{ field: "team", operator: "contains", value: "Design" }])
})

it("switches saved views and requests named additions and removal", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const save = vi.fn()
  const remove = vi.fn()
  render(
    <SavedViews
      label="Issue view"
      views={[
        { id: "all", label: "All" },
        { id: "own", label: "My issues" },
      ]}
      defaultValue="all"
      onValueChange={change}
      onSave={save}
      onRemove={remove}
    />,
  )
  await user.selectOptions(screen.getByRole("combobox", { name: "Issue view" }), "own")
  expect(change).toHaveBeenCalledWith("own")
  await user.click(screen.getByRole("button", { name: "Remove view" }))
  expect(remove).toHaveBeenCalledWith("own")
  await user.type(screen.getByRole("textbox", { name: "New view name" }), "  Review queue  ")
  await user.click(screen.getByRole("button", { name: "Save view" }))
  expect(save).toHaveBeenCalledWith("Review queue")
})

it("announces bulk selection and delegates actions and clearing", async () => {
  const user = userEvent.setup()
  const archive = vi.fn()
  const clear = vi.fn()
  const { rerender } = render(
    <BulkActionBar
      count={2}
      actions={[{ id: "archive", label: "Archive", onSelect: archive }]}
      onClear={clear}
    />,
  )
  expect(screen.getByRole("status")).toHaveTextContent("2 selected")
  await user.click(screen.getByRole("button", { name: "Archive" }))
  await user.click(screen.getByRole("button", { name: "Clear selection" }))
  expect(archive).toHaveBeenCalledTimes(1)
  expect(clear).toHaveBeenCalledTimes(1)
  rerender(<BulkActionBar count={0} actions={[]} />)
  expect(screen.queryByRole("status")).toBeNull()
})

it("resizes columns, toggles direction, and supports grid endpoints", async () => {
  const user = userEvent.setup()
  const resize = vi.fn()
  const change = vi.fn()
  render(
    <DataGrid
      label="Contributors"
      rows={rows}
      columns={columns}
      defaultSort={{ column: "count", direction: "ascending" }}
      resizable
      onColumnResize={resize}
      onSortChange={change}
    />,
  )
  const grid = screen.getByRole("grid", { name: "Contributors" })
  await user.click(within(grid).getByRole("button", { name: "Count" }))
  expect(change).toHaveBeenCalledWith({ column: "count", direction: "descending" })
  const first = within(grid).getByRole("row", { name: "Bea 7" })
  const name = within(first).getByRole("gridcell", { name: "Bea" })
  name.focus()
  await user.keyboard("{End}{ArrowDown}")
  expect(within(grid).getByRole("gridcell", { name: "3" })).toHaveFocus()
  await user.keyboard("{Home}{ArrowUp}")
  expect(name).toHaveFocus()
  await user.keyboard("{ArrowLeft}")
  expect(name).toHaveFocus()
  fireEvent.change(screen.getByRole("slider", { name: "Width for Count" }), { target: { value: 240 } })
  expect(resize).toHaveBeenCalledWith("count", 240)
})

it("supports controlled selection and uses display renderers without mutating the sort order", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const selected = ["a"]
  const schema = [
    {
      id: "display",
      label: "Display",
      value: () => null,
      render: (row: (typeof rows)[number]) => <strong>{row.name}</strong>,
    },
  ]
  const { rerender } = render(
    <DataGrid
      label="Grid"
      rows={rows}
      columns={schema}
      selectedIds={selected}
      onSelectionChange={change}
      sort={null}
    />,
  )
  const checkbox = screen.getByRole("checkbox", { name: "Select a" })
  await user.click(checkbox)
  expect(change).toHaveBeenCalledWith([])
  expect(checkbox).toBeChecked()
  expect(screen.getByRole("gridcell", { name: "Aku" })).toContainHTML("<strong>Aku</strong>")
  rerender(<DataGrid label="Grid" rows={[]} columns={schema} selectable />)
  expect(screen.getByRole("gridcell", { name: "No rows" })).toBeVisible()
})

it("renders virtual empty states and accepts keyed items with fallback sizes", () => {
  const { rerender } = render(
    <VirtualList
      label="Entries"
      items={[]}
      itemHeight={0}
      height={NaN}
      overscan={NaN}
      renderItem={(item: string) => item}
    />,
  )
  expect(screen.getByRole("listitem")).toHaveTextContent("No items")
  rerender(
    <VirtualList
      label="Entries"
      items={["First"]}
      itemHeight={20}
      height={80}
      overscan={0}
      getKey={(item) => item}
      renderItem={(item) => item}
    />,
  )
  expect(screen.getByRole("listitem")).toHaveTextContent("First")
})

it("updates a controlled rule and exposes unavailable fields from previously saved rules", async () => {
  const user = userEvent.setup()
  const update = vi.fn()
  render(
    <FilterBuilder
      legend="Filters"
      fields={[{ id: "project", label: "Project" }]}
      value={[{ field: "old", operator: "contains", value: "Design" }]}
      onValueChange={update}
    />,
  )
  expect(screen.getByRole("option", { name: "Unknown field" })).toBeVisible()
  await user.selectOptions(screen.getByRole("combobox", { name: "Filter 1 field" }), "project")
  expect(update).toHaveBeenLastCalledWith([{ field: "project", operator: "contains", value: "Design" }])
  await user.selectOptions(screen.getByRole("combobox", { name: "Filter 1 operator" }), "not-equals")
  expect(update).toHaveBeenLastCalledWith([{ field: "old", operator: "not-equals", value: "Design" }])
})

it("preserves protected views and ignores empty names on keyboard save", async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  const change = vi.fn()
  render(
    <SavedViews
      label="Views"
      views={[
        { id: "all", label: "All", protected: true },
        { id: "mine", label: "Mine" },
      ]}
      value="all"
      onValueChange={change}
      onSave={save}
      onRemove={() => {}}
    />,
  )
  expect(screen.queryByRole("button", { name: "Remove view" })).toBeNull()
  const name = screen.getByRole("textbox", { name: "New view name" })
  await user.type(name, "   {Enter}")
  expect(save).not.toHaveBeenCalled()
  await user.type(name, "New{Enter}")
  expect(save).toHaveBeenCalledWith("New")
  await user.selectOptions(screen.getByRole("combobox", { name: "Views" }), "mine")
  expect(change).toHaveBeenCalledWith("mine")
  expect(screen.getByRole("combobox", { name: "Views" })).toHaveValue("all")
})

it("localizes grid controls without changing selected IDs or caller content", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <DataGrid
        label="Contributors"
        rows={rows}
        columns={columns}
        selectable
        resizable
        onSelectionChange={change}
      />
    </LimoLocaleProvider>,
  )
  const grid = screen.getByRole("grid", { name: "Contributors" })
  expect(within(grid).getByRole("columnheader", { name: "选择" })).toBeVisible()
  expect(within(grid).getByRole("slider", { name: "Name 列宽" })).toBeVisible()
  await user.click(within(grid).getByRole("checkbox", { name: "选择 Bea" }))
  expect(change).toHaveBeenCalledWith(["b"])
  rerender(
    <LimoLocaleProvider locale="en">
      <DataGrid
        label="Contributors"
        rows={rows}
        columns={columns}
        selectable
        resizable
        onSelectionChange={change}
      />
    </LimoLocaleProvider>,
  )
  expect(within(grid).getByRole("checkbox", { name: "Select Bea" })).toBeChecked()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <DataGrid label="Contributors" rows={[]} columns={columns} />
      <Table label="Contributors table" rows={[]} columns={columns} emptyMessage="Custom empty" />
    </LimoLocaleProvider>,
  )
  expect(within(screen.getByRole("grid")).getByText("暂无数据")).toBeVisible()
  expect(within(screen.getByRole("table")).getByText("Custom empty")).toBeVisible()
})
