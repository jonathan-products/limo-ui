import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Inspection } from "./Inspection"
import { ticketCopy } from "./ticketCopy"

const props = {
  file: 0,
  kind: "fare",
  view: "preview",
  applied: true,
  onFile: vi.fn(),
} as const
const version = (name: string) => screen.getByRole("radio", { name })
const amount = () => screen.getByLabelText("Total fare")

it("keeps the passenger and bike choices when comparing the patch with its base", () => {
  const { rerender } = render(<Inspection {...props} applied={false} />)
  expect(amount()).toHaveTextContent("$18.00")
  expect(screen.queryByRole("radio", { name: "Patch" })).toBeNull()
  rerender(<Inspection {...props} />)
  expect(amount()).toHaveTextContent("$22.00")
  const add = screen.getByRole("button", { name: "Add passenger" })
  const remove = screen.getByRole("button", { name: "Remove passenger" })
  expect(remove).toBeDisabled()
  fireEvent.click(add)
  expect(amount()).toHaveTextContent("$40.00")
  fireEvent.click(version("Base"))
  expect(amount()).toHaveTextContent("$36.00")
  fireEvent.click(version("Patch"))
  expect(amount()).toHaveTextContent("$40.00")
  fireEvent.click(remove)
  fireEvent.click(screen.getByRole("switch", { name: "Bring a bike" }))
  expect(amount()).toHaveTextContent("$18.00")
})

it("checks the case-insensitive filter, no results, base and task changes", () => {
  const { rerender } = render(<Inspection {...props} kind="route" />)
  const field = screen.getByRole("searchbox", { name: "Search ports" })
  expect(screen.getAllByRole("listitem")).toHaveLength(1)
  fireEvent.change(field, { target: { value: "fog" } })
  expect(screen.getByText("No ports found")).toBeVisible()
  fireEvent.click(version("Base"))
  expect(screen.getAllByRole("listitem")).toHaveLength(3)
  fireEvent.click(version("Patch"))
  fireEvent.change(field, { target: { value: " PiNe " } })
  expect(screen.getByRole("listitem")).toHaveTextContent("Pine Cove")
  fireEvent.change(field, { target: { value: "" } })
  expect(screen.getAllByRole("listitem")).toHaveLength(3)
  rerender(<Inspection {...props} kind="boarding" />)
  expect(screen.queryByRole("searchbox")).toBeNull()
  const slider = screen.getByRole("slider", { name: "Minutes to boarding" })
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("1h 05m")
  fireEvent.click(version("Base"))
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("65m")
  fireEvent.click(version("Patch"))
  fireEvent.change(slider, { target: { value: "5" } })
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("5m")
})

it.each(["fare", "route", "boarding"] as const)("shows actual %s edits only after writing", (kind) => {
  const diff = { ...props, view: "diff", kind, onFile: vi.fn() } as const
  const { rerender } = render(<Inspection {...diff} applied={false} />)
  expect(screen.getByText("No changes yet")).toBeVisible()
  expect(screen.queryByRole("tree")).toBeNull()
  rerender(<Inspection {...diff} />)
  expect(screen.getByRole("table", { name: "Changes in src/" + kind + ".ts" })).toHaveTextContent(
    "removed:",
  )
  const test = "tests/" + kind + ".test.ts"
  fireEvent.click(screen.getByText(test))
  expect(diff.onFile).toHaveBeenCalledWith(1)
  rerender(<Inspection {...diff} file={1} />)
  expect(screen.getByRole("table", { name: "Changes in " + test })).toHaveTextContent("added:")
})

it("derives previews from the selected worktree and reports immutable edits to its owner", () => {
  const sample = { version: "patch", passengers: 3, bike: false, query: "west", minutes: 80 }
  const onSample = vi.fn()
  const preview = { ...props, sample, onSample }
  const { rerender } = render(<Inspection {...preview} />)
  expect(amount()).toHaveTextContent("$54.00")
  fireEvent.click(screen.getByRole("switch", { name: "Bring a bike" }))
  expect(onSample).toHaveBeenCalledWith({ ...sample, bike: true })
  expect(amount()).toHaveTextContent("$54.00")
  rerender(<Inspection {...preview} kind="boarding" />)
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("1h 20m")
  rerender(<Inspection {...preview} kind="route" />)
  expect(screen.getByRole("listitem")).toHaveTextContent("West Quay")
  fireEvent.click(version("Base"))
  expect(onSample).toHaveBeenCalledWith({ ...sample, version: "base" })
  rerender(<Inspection {...preview} view="diff" file={99} />)
  expect(screen.getByRole("table", { name: "Changes in src/fare.ts" })).toBeVisible()
})

it("preserves focus, fares and the chosen revision across locale changes", () => {
  const { rerender } = render(<Inspection {...props} />)
  const add = screen.getByRole("button", { name: "Add passenger" })
  fireEvent.click(add)
  fireEvent.click(version("Base"))
  add.focus()
  rerender(<Inspection {...props} locale="zh-CN" />)
  expect(screen.getByRole("region", { name: "Harbor 预览" })).toHaveAttribute("lang", "zh-CN")
  expect(screen.getByText("7月18日 周六")).toBeVisible()
  expect(screen.getByText("45 分钟")).toBeVisible()
  expect(screen.getByRole("button", { name: "增加乘客" })).toHaveFocus()
  expect(screen.getByRole("button", { name: "减少乘客" })).toBeEnabled()
  expect(screen.getByLabelText("乘客人数")).toHaveTextContent("2")
  expect(version("原版")).toBeChecked()
  expect(screen.getByLabelText("总票价")).toHaveTextContent("$36.00")
  fireEvent.click(version("补丁"))
  expect(screen.getByLabelText("总票价")).toHaveTextContent("$40.00")
  fireEvent.click(screen.getByRole("switch", { name: "携带自行车" }))
  rerender(<Inspection {...props} locale="en" />)
  expect(version("Patch")).toBeChecked()
  expect(amount()).toHaveTextContent("$36.00")
  expect(screen.getByRole("switch", { name: "Bring a bike" })).not.toBeChecked()
})

it("retains search text and countdown values while translating units and empty results", () => {
  const { rerender } = render(<Inspection {...props} kind="route" locale="zh-CN" />)
  const search = screen.getByRole("searchbox", { name: "搜索港口" })
  expect(search).toHaveValue("pine")
  expect(screen.getByRole("listitem")).toHaveTextContent("Pine Cove")
  fireEvent.change(search, { target: { value: "lost" } })
  expect(screen.getByText("未找到港口")).toBeVisible()
  rerender(<Inspection {...props} kind="route" />)
  expect(screen.getByRole("searchbox", { name: "Search ports" })).toHaveValue("lost")
  rerender(<Inspection {...props} kind="boarding" locale="zh-CN" />)
  expect(screen.getByLabelText("距登船还有")).toHaveTextContent("1 小时 05 分钟")
  const slider = screen.getByRole("slider", { name: "距登船时间（分钟）" })
  fireEvent.change(slider, { target: { value: "125" } })
  expect(slider).toHaveAttribute("aria-valuetext", "125 分钟")
  fireEvent.click(version("原版"))
  expect(screen.getByLabelText("距登船还有")).toHaveTextContent("125 分钟")
  rerender(<Inspection {...props} kind="boarding" />)
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("125m")
})

it("keeps selected file identity and code intact when translating the review", () => {
  const diff = { ...props, view: "diff", file: 1 } as const
  const { rerender } = render(<Inspection {...diff} />)
  const code = (table: HTMLElement) =>
    Array.from(table.querySelectorAll("code"), (line) => line.textContent)
  const original = code(screen.getByRole("table"))
  rerender(<Inspection {...diff} locale="zh-CN" />)
  expect(screen.getByRole("region", { name: "文件变更" })).toBeVisible()
  expect(screen.getByRole("tree", { name: "已更改的文件" })).toBeVisible()
  const selected = screen.getByRole("treeitem", { name: "tests/fare.test.ts" })
  expect(selected).toHaveAttribute("aria-selected", "true")
  expect(selected).toHaveAccessibleDescription("文件")
  expect(code(screen.getByRole("table", { name: "tests/fare.test.ts 的变更" }))).toEqual(original)
  rerender(<Inspection {...diff} applied={false} locale="zh-CN" />)
  expect(screen.getByRole("status")).toHaveTextContent("暂无变更")
  rerender(<Inspection {...props} applied={false} locale="zh-CN" />)
  expect(screen.getByText("仅原版")).toBeVisible()
})

it("provides every ticket label and formatter in both languages", () => {
  const keys = Object.keys(ticketCopy.en) as (keyof typeof ticketCopy.en)[]
  expect(Object.keys(ticketCopy["zh-CN"]).sort()).toEqual([...keys].sort())
  for (const key of keys) {
    const translated = ticketCopy["zh-CN"][key]
    expect(typeof translated).toBe(typeof ticketCopy.en[key])
    if (typeof translated === "string") expect(translated.trim()).not.toBe("")
  }
})
