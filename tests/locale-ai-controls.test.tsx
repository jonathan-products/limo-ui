import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import { ExecutionBadge } from "../src/ai/execution-status"
import {
  ToolApproval,
  RunTrace,
  ToolCallInspector,
  PromptVariables,
  PromptLibrary,
  AgentSteering,
  AgentChangeLedger,
  type ToolApprovalRequest,
} from "@limo-ui/react"

const request: ToolApprovalRequest = {
  id: "locale-approval",
  tool: "Publish report",
  risk: "low",
  summary: "Caller-provided summary",
  allowEdit: true,
  arguments: [{ name: "destination", label: "Destination", value: "Team", type: "text", required: true }],
}

it("relabels approval chrome and built-in validation without changing caller text or draft", async () => {
  const decide = vi.fn().mockRejectedValue(new Error("private implementation detail"))
  const view = render(
    <LimoLocaleProvider locale="en">
      <ToolApproval request={request} onDecision={decide} />
    </LimoLocaleProvider>,
  )
  fireEvent.change(screen.getByRole("textbox", { name: "Destination" }), { target: { value: "" } })
  fireEvent.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(screen.getByText("Enter a value.")).toBeVisible()
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ToolApproval request={request} onDecision={decide} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("请输入一个值。")).toBeVisible()
  expect(screen.getByRole("textbox", { name: "Destination" })).toHaveValue("")
  expect(screen.getByText("Caller-provided summary")).toBeVisible()
  expect(screen.getByText("低风险")).toBeVisible()
  fireEvent.change(screen.getByRole("textbox", { name: "Destination" }), { target: { value: "New team" } })
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "批准修改" }))
  })
  expect(screen.getByRole("alert")).toHaveTextContent("无法提交决定，请重试。")
  expect(decide).toHaveBeenCalledWith(
    expect.objectContaining({ decision: "approve", arguments: { destination: "New team" } }),
  )
  view.rerender(
    <LimoLocaleProvider locale="en">
      <ToolApproval request={request} onDecision={decide} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to submit the decision. Try again.")
  expect(screen.getByRole("textbox", { name: "Destination" })).toHaveValue("New team")
})

it("localizes trace status and search labels while keeping names, selection and details", () => {
  const spans = [
    { id: "one", name: "Read file", status: "complete" as const, startMs: 0, durationMs: 100 },
    {
      id: "two",
      name: "Run test",
      status: "error" as const,
      startMs: 100,
      durationMs: 1000,
      details: "Caller error",
    },
  ]
  const view = render(
    <LimoLocaleProvider locale="en">
      <RunTrace title="Host trace" spans={spans} />
    </LimoLocaleProvider>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Run test Error" }))
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <RunTrace title="Host trace" spans={spans} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Run test 错误" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("region", { name: "跨度详情" })).toHaveTextContent("Caller error")
  fireEvent.change(screen.getByRole("searchbox", { name: "筛选跨度" }), { target: { value: "错误" } })
  expect(screen.getByRole("status")).toHaveTextContent("1 / 2 个跨度")
  expect(screen.getByRole("button", { name: "Run test 错误" })).toBeVisible()
})

it("localizes execution statuses and inspector owned labels but preserves raw tool input", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <ExecutionBadge status="failed" />
      <ToolCallInspector
        calls={[{ id: "a", name: "Host call", status: "completed", input: '{"code":0}' }]}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("失败")).toBeVisible()
  const inspector = screen.getByRole("region", { name: "工具调用" })
  expect(within(inspector).getByRole("button", { name: "Host call 已完成" })).toBeVisible()
  expect(within(inspector).getByLabelText("工具输入")).toHaveTextContent('{"code":0}')
  expect(within(inspector).getByText("无输出")).toBeVisible()
})

it("localizes prompt previews and the library while preserving variable drafts and host templates", () => {
  const prompts = [{ id: "raw", title: "Host title", prompt: "Keep {{raw}} untouched." }]
  const usePrompt = vi.fn()
  const view = render(
    <LimoLocaleProvider locale="en">
      <PromptVariables template="Hi {{name}}" defaultValue={{ name: "Ada" }} />
      <PromptLibrary prompts={prompts} onUse={usePrompt} />
    </LimoLocaleProvider>,
  )
  fireEvent.change(screen.getByRole("textbox", { name: "name" }), { target: { value: "Edited" } })
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <PromptVariables template="Hi {{name}}" defaultValue={{ name: "Ada" }} />
      <PromptLibrary prompts={prompts} onUse={usePrompt} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByLabelText("提示词预览")).toHaveTextContent("Hi Edited")
  expect(screen.getByPlaceholderText("标题、主题或文本")).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "使用提示词" }))
  expect(usePrompt).toHaveBeenCalledWith("Keep {{raw}} untouched.", "raw")
  fireEvent.change(screen.getByPlaceholderText("标题、主题或文本"), { target: { value: "nonexistent" } })
  expect(screen.getByRole("status")).toHaveTextContent("未找到匹配提示词。")
})

it("localizes undo and steering controls without altering host IDs or directions", () => {
  const undo = vi.fn()
  const submit = vi.fn()
  render(
    <LimoLocaleProvider locale="zh-CN">
      <AgentChangeLedger changes={[{ id: "a", title: "Host change" }]} onUndo={undo} />
      <AgentSteering onSubmit={submit} />
    </LimoLocaleProvider>,
  )
  fireEvent.click(screen.getByRole("button", { name: "撤销 Host change" }))
  const dialog = screen.getByRole("dialog", { name: "撤销「Host change」？" })
  expect(within(dialog).getByText("没有其他已应用变更依赖此变更。")).toBeVisible()
  fireEvent.click(within(dialog).getByRole("button", { name: "撤销变更" }))
  expect(undo).toHaveBeenCalledWith("a", [])
  fireEvent.change(screen.getByRole("textbox", { name: "指示" }), { target: { value: "Host direction" } })
  fireEvent.change(screen.getByRole("combobox", { name: "应用时机" }), { target: { value: "now" } })
  fireEvent.click(screen.getByRole("button", { name: "发送指示" }))
  expect(submit).toHaveBeenCalledWith({ direction: "Host direction", timing: "now" })
})
