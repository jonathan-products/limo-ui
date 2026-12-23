import { LimoLocaleProvider } from "@limo-ui/react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { it, expect, afterEach } from "vitest"
import { OrcaCase } from "./OrcaCase"
import { copy } from "./copy"

function Workspace({ locale = "en" }: { locale?: "en" | "zh-CN" }) {
  return (
    <LimoLocaleProvider locale={locale}>
      <OrcaCase locale={locale} />
    </LimoLocaleProvider>
  )
}

afterEach(cleanup)
const button = (name: string | RegExp) => screen.getByRole("button", { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
it("keeps the same keys in both workspace dictionaries", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  expect(Object.values(copy["zh-CN"]).every(Boolean)).toBe(true)
})
it("switches the same workspace in place, including unsent chat, chosen file and preview", () => {
  const { rerender } = render(<Workspace />)
  fireEvent.change(screen.getByLabelText("Ask agent"), { target: { value: "Offline · original input" } })
  fireEvent.click(screen.getByLabelText("Add passenger"))
  fireEvent.click(screen.getByText("tests/fare.test.ts"))
  rerender(<Workspace locale="zh-CN" />)
  expect(screen.getByLabelText("询问智能体")).toHaveValue("Offline · original input")
  expect(button("发送消息")).toBeEnabled()
  expect(screen.getByRole("columnheader", { name: "原行号" })).toBeInTheDocument()
  expect(button("差异")).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("treeitem", { name: "tests/fare.test.ts" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  click("预览")
  expect(screen.getByLabelText("总票价")).toHaveTextContent("$40.00")
})
it("preserves the actual task and previous draft when switching language from another worktree", () => {
  const { rerender } = render(<Workspace locale="zh-CN" />)
  fireEvent.change(screen.getByLabelText("询问智能体"), { target: { value: "Offline · original input" } })
  click(/港口搜索/)
  rerender(<Workspace locale="en" />)
  expect(button("Resume")).toBeEnabled()
  click(/Bike fares/)
  expect(screen.getByLabelText("Ask agent")).toHaveValue("Offline · original input")
})
it("retains a filtered trace and the selected span when the language changes", () => {
  const { rerender } = render(<Workspace />)
  click("Trace")
  const search = screen.getByLabelText("Filter spans")
  fireEvent.change(search, { target: { value: "Write patch" } })
  click("Write patch Complete")
  rerender(<Workspace locale="zh-CN" />)
  expect(screen.getByLabelText("筛选步骤")).toHaveValue("Write patch")
  expect(screen.getByText("1 / 4 个步骤")).toBeVisible()
  expect(button("写入补丁 已完成")).toHaveAccessibleDescription("开始于 6 秒，耗时 3 秒")
  expect(screen.getByRole("region", { name: "步骤详情" })).toHaveTextContent("自行车附加费")
  fireEvent.change(search, { target: { value: "已完成" } })
  rerender(<Workspace />)
  expect(screen.getByLabelText("Filter spans")).toHaveValue("已完成")
  expect(screen.getByText("4 spans")).toBeVisible()
  expect(button("Write patch Complete")).toHaveAttribute("aria-pressed", "true")
})
it("keeps search and paused worktree visible across a language switch", () => {
  const { rerender } = render(<Workspace locale="zh-CN" />)
  fireEvent.change(screen.getByLabelText("搜索工作树"), { target: { value: "港口搜索" } })
  click(/港口搜索/)
  rerender(<Workspace />)
  expect(screen.getByLabelText("Search worktrees")).toHaveValue("港口搜索")
  expect(button(/Port search/)).toHaveAttribute("aria-current", "true")
})
