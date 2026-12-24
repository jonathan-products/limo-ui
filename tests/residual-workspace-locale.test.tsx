import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  DockablePanel,
  KanbanBoard,
  LimoLocaleProvider,
  Result,
  SortableList,
  VirtualList,
} from "@limo-ui/react"

it("localizes board and reordering controls while retaining caller names and item IDs", async () => {
  const user = userEvent.setup()
  const move = vi.fn()
  const reorder = vi.fn()
  const cards = [{ id: "one", title: "Raw card", columnId: "todo" }]
  const columns = [
    { id: "todo", title: "To do" },
    { id: "done", title: "Done" },
  ]
  const items = [
    { id: "a", label: "Raw A" },
    { id: "b", label: "Raw B" },
  ]
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <KanbanBoard cards={cards} columns={columns} onMove={move} />
      <SortableList label="Caller list" items={items} onReorder={reorder} />
    </LimoLocaleProvider>,
  )
  const select = screen.getByRole("combobox", { name: "Move Raw card to column" })
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <KanbanBoard cards={cards} columns={columns} onMove={move} />
      <SortableList label="Caller list" items={items} onReorder={reorder} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("combobox", { name: "将 Raw card 移至列" })).toBe(select)
  expect(screen.getByText("暂无卡片")).toBeVisible()
  await user.selectOptions(select, "done")
  expect(move).toHaveBeenCalledExactlyOnceWith("one", "done")
  await user.click(screen.getByRole("button", { name: "向上移动 Raw B" }))
  expect(reorder).toHaveBeenCalledExactlyOnceWith([items[1], items[0]])
  expect(screen.getByRole("list", { name: "Caller list" })).toBeVisible()
})

it("keeps dockable panel draft and allows explicit caller labels over localized defaults", async () => {
  const user = userEvent.setup()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <DockablePanel label="Inspector" primary="Workspace" labels={{ close: "Host close" }}>
        <input aria-label="Draft" />
      </DockablePanel>
    </LimoLocaleProvider>,
  )
  const panel = screen.getByRole("complementary", { name: "Inspector" })
  const input = within(panel).getByRole("textbox", { name: "Draft" })
  await user.type(input, "Unsubmitted draft")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <DockablePanel label="Inspector" primary="Workspace" labels={{ close: "Host close" }}>
        <input aria-label="Draft" />
      </DockablePanel>
    </LimoLocaleProvider>,
  )
  expect(within(panel).getByRole("textbox", { name: "Draft" })).toBe(input)
  expect(input).toHaveValue("Unsubmitted draft")
  expect(within(panel).getByRole("button", { name: "Host close" })).toBeVisible()
  const dock = within(panel).getByRole("button", { name: "将面板停靠至侧边" })
  if (dock.getAttribute("aria-disabled") === "true")
    expect(dock).toHaveAttribute("title", "工作区宽度不足，无法停靠")
})

it("localizes only stock Result and VirtualList fallbacks, preserving caller overrides", () => {
  const common = { items: [] as string[], height: 100, itemHeight: 20, renderItem: (name: string) => name }
  render(
    <LimoLocaleProvider locale="zh-CN">
      <Result title="Raw result" status="success" />
      <Result title="Override result" status="error" statusLabel="Host status" />
      <VirtualList {...common} label="Stock list" />
      <VirtualList {...common} label="Override list" emptyMessage="Host empty" />
      <VirtualList {...common} label="Silent list" emptyMessage={null} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("group", { name: "Raw result 成功" })).toHaveAttribute("data-status", "success")
  expect(screen.getByRole("group", { name: "Override result Host status" })).toHaveAttribute(
    "data-status",
    "error",
  )
  expect(within(screen.getByRole("list", { name: "Stock list" })).getByText("暂无项目")).toBeVisible()
  expect(within(screen.getByRole("list", { name: "Override list" })).getByText("Host empty")).toBeVisible()
  expect(
    within(screen.getByRole("list", { name: "Silent list" })).getByRole("listitem"),
  ).toBeEmptyDOMElement()
})
