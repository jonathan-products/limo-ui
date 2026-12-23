import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale.js"
import { CommandPalette, Popconfirm, ToastProvider, useToast } from "../src/overlays/index.js"

it("changes command palette stock labels while preserving open state, query and caller command IDs", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  const items = [{ id: "save-id", label: "Original command", group: "Original group" }]
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <CommandPalette defaultOpen items={items} onSelect={select} />
    </LimoLocaleProvider>,
  )
  const field = await screen.findByRole("combobox", { name: "Search commands…" })
  await user.type(field, "missing")
  expect(screen.getByText("No matching commands")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <CommandPalette defaultOpen items={items} onSelect={select} />
    </LimoLocaleProvider>,
  )
  const panel = screen.getByRole("dialog", { name: "命令" })
  expect(within(panel).getByRole("combobox", { name: "搜索命令…" })).toBe(field)
  expect(field).toHaveValue("missing")
  expect(within(panel).getByRole("button", { name: "关闭" })).toBeVisible()
  expect(within(panel).getByText("没有匹配的命令")).toBeVisible()
  await user.clear(field)
  expect(within(panel).getByText("Original group")).toBeVisible()
  await user.click(within(panel).getByRole("option", { name: "Original command" }))
  expect(select).toHaveBeenCalledExactlyOnceWith("save-id")
})

it("uses caller command-palette labels verbatim even with a Chinese provider", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <CommandPalette
        defaultOpen
        items={[]}
        title="Host title"
        placeholder="Host search"
        closeLabel="Host dismiss"
        empty="Host empty"
      />
    </LimoLocaleProvider>,
  )
  const panel = screen.getByRole("dialog", { name: "Host title" })
  expect(within(panel).getByRole("combobox", { name: "Host search" })).toBeVisible()
  expect(within(panel).getByRole("button", { name: "Host dismiss" })).toBeVisible()
  expect(within(panel).getByRole("status")).toBeVisible()
  expect(within(panel).getByRole("status")).toHaveTextContent("Host empty")
})

it("localizes an open confirmation and invokes its host action only once", async () => {
  const user = userEvent.setup()
  const confirm = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <Popconfirm trigger={<button>Open sample</button>} title="Host question" onConfirm={confirm} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Open sample" }))
  expect(screen.getByRole("button", { name: "Cancel" })).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Popconfirm trigger={<button>Open sample</button>} title="Host question" onConfirm={confirm} />
    </LimoLocaleProvider>,
  )
  const panel = screen.getByRole("dialog", { name: "Host question" })
  expect(within(panel).getByRole("button", { name: "取消" })).toBeVisible()
  await user.click(within(panel).getByRole("button", { name: "确认" }))
  expect(confirm).toHaveBeenCalledOnce()
})

it("localizes the notification viewport and dismissal without losing an existing host toast", async () => {
  const user = userEvent.setup()
  function Notify() {
    const { add } = useToast()
    return <button onClick={() => add({ title: "Host content", timeout: 0 })}>Send notification</button>
  }
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <ToastProvider>
        <Notify />
      </ToastProvider>
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Send notification" }))
  expect(await screen.findByText("Host content")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ToastProvider>
        <Notify />
      </ToastProvider>
    </LimoLocaleProvider>,
  )
  const viewport = screen.getByRole("region", { name: "通知" })
  expect(within(viewport).getByText("Host content")).toBeVisible()
  await user.click(within(viewport).getByRole("button", { name: "关闭通知" }))
  await waitFor(() => expect(screen.queryByText("Host content")).toBeNull())
})
