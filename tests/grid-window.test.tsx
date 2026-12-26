import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { DataGrid } from "@limo-ui/react"

const rows = Array.from({ length: 120 }, (_, i) => ({ id: "Run " + (i + 1), date: i + 1 }))
const columns = [
  { id: "name", label: "Run", value: (row: (typeof rows)[number]) => row.id, sortable: true },
  { id: "date", label: "Order", value: (row: (typeof rows)[number]) => row.date, sortable: true },
]
const props = {
  label: "Runs",
  rows,
  columns,
  selectable: true,
  freezeFirstColumn: true,
  virtualized: { height: 240, rowHeight: 48, overscan: 1 },
}
const cell = (name: string) => screen.getByRole("gridcell", { name })
it("anchors a tap to the windowed row even when the browser toggles without focusing", () => {
  const change = vi.fn()
  render(<DataGrid {...props} onSelectionChange={change} />)
  const check = screen.getByRole("checkbox", { name: "Select Run 2" })
  act(() => screen.getByRole("grid").focus())
  fireEvent.click(check)
  expect(check).toHaveFocus()
  expect(change).toHaveBeenCalledExactlyOnceWith(["Run 2"])
})

it("mounts a bounded set with absolute positions and jumps to either end without losing focus", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<DataGrid {...props} onSelectionChange={change} />)
  expect(screen.getAllByRole("row").length).toBeLessThan(12)
  expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "121")
  act(() => cell("Run 1").focus())
  await user.keyboard("{Control>}{End}{/Control} ")
  expect(cell("120")).toHaveFocus()
  expect(cell("120").closest("tr")).toHaveAttribute("aria-rowindex", "121")
  expect(change).toHaveBeenCalledWith(["Run 120"])
  await user.keyboard("{Home}{PageUp}")
  const previous = document.activeElement!.textContent
  expect(previous).toMatch(/^Run 11/)
  await user.keyboard("{PageDown}")
  expect(cell("Run 120")).toHaveFocus()
  await user.keyboard("{Control>}{Home}{/Control}")
  expect(cell("Run 1")).toHaveFocus()
})

it("follows a sorted ID, restores the nearest surviving row and never steals an unrelated focus", () => {
  const view = (records: typeof rows, descending = false) => (
    <>
      <button>Outside</button>
      <DataGrid
        {...props}
        rows={records}
        sort={{ column: "date", direction: descending ? "descending" : "ascending" }}
        selectedIds={["Run 2"]}
      />
    </>
  )
  const { rerender } = render(view(rows))
  act(() => cell("Run 2").focus())
  rerender(view(rows, true))
  expect(cell("Run 2")).toHaveFocus()
  expect(cell("Run 2").closest("tr")).toHaveAttribute("aria-selected", "true")
  expect(cell("Run 2").closest("tr")).toHaveAttribute("aria-rowindex", "120")
  rerender(
    view(
      rows.filter((row) => row.id !== "Run 2"),
      true,
    ),
  )
  expect(cell("Run 1")).toHaveFocus()
  rerender(view([]))
  expect(screen.getByRole("grid")).toHaveFocus()
  act(() => screen.getByRole("button", { name: "Outside" }).focus())
  rerender(view(rows))
  expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus()
})

it("recycles a scrolled-out focus to a visible row and reports the full result set to bulk selection", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<DataGrid {...props} onSelectionChange={change} />)
  const host = screen.getByRole("grid").parentElement!
  act(() => cell("Run 1").focus())
  fireEvent.scroll(host, { target: { scrollTop: 48 * 80 } })
  expect(cell("Run 81")).toHaveFocus()
  expect(screen.queryByText("Run 1")).toBeNull()
  await user.click(screen.getByRole("checkbox", { name: "Select visible rows" }))
  expect(change).toHaveBeenCalledWith(rows.map((row) => row.id))
})
