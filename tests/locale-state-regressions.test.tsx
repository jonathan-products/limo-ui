import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  AgentPlanEditor,
  LimoLocaleProvider,
  RunTrace,
  ToolApproval,
  type LimoLocale,
  type ToolApprovalRequest,
} from "@limo-ui/react"

it("retains required-field validation when a translated request recreates its fields", () => {
  const decide = vi.fn()
  const card = (locale: LimoLocale, label: string, value = "Team") => (
    <LimoLocaleProvider locale={locale}>
      <ToolApproval
        request={{
          id: "same",
          tool: "Review",
          risk: "medium",
          allowEdit: true,
          arguments: [{ name: "audience", label, type: "text", value, required: true }],
        }}
        onDecision={decide}
      />
    </LimoLocaleProvider>
  )
  const view = render(card("en", "Audience"))
  fireEvent.change(screen.getByRole("textbox", { name: "Audience" }), { target: { value: "" } })
  fireEvent.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(screen.getByText("Enter a value.")).toBeVisible()
  expect(screen.getByRole("textbox", { name: "Audience" })).toHaveAttribute("aria-invalid", "true")
  view.rerender(card("zh-CN", "受众"))
  expect(screen.getByRole("textbox", { name: "受众" })).toHaveValue("")
  expect(screen.getByRole("textbox", { name: "受众" })).toHaveAttribute("aria-invalid", "true")
  expect(screen.getByText("请输入一个值。")).toBeVisible()
  expect(decide).not.toHaveBeenCalled()
  // A changed actual payload must not inherit the old draft or stale validation.
  view.rerender(card("zh-CN", "受众", "New group"))
  expect(screen.getByRole("textbox", { name: "受众" })).toHaveValue("New group")
  expect(screen.getByRole("textbox", { name: "受众" })).not.toHaveAttribute("aria-invalid")
  expect(screen.queryByText("请输入一个值。")).not.toBeInTheDocument()
})

it("matches cloned translated fields by contract through reorder without sharing duplicate validation", () => {
  const decide = vi.fn()
  const rows = [
    { name: "audience", label: "Audience", type: "text", value: "Team", required: true },
    { name: "duplicate", label: "First", type: "text", value: "one" },
    { name: "duplicate", label: "Second", type: "text", value: "two" },
  ] as const satisfies NonNullable<ToolApprovalRequest["arguments"]>
  const card = (locale: LimoLocale, fields: NonNullable<ToolApprovalRequest["arguments"]>) => (
    <LimoLocaleProvider locale={locale}>
      <ToolApproval
        request={{ id: "identity", tool: "Review", risk: "medium", allowEdit: true, arguments: fields }}
        onDecision={decide}
      />
    </LimoLocaleProvider>
  )
  const view = render(card("en", rows))
  fireEvent.change(screen.getByRole("textbox", { name: "Audience" }), { target: { value: "" } })
  fireEvent.click(screen.getByRole("button", { name: "Approve edits" }))
  expect(screen.getByRole("textbox", { name: "Second" })).toHaveAccessibleDescription(
    "Argument names must be unique.",
  )
  view.rerender(
    card("zh-CN", [
      { ...rows[2], label: "第二" },
      { ...rows[0], label: "受众" },
      { ...rows[1], label: "第一" },
    ]),
  )
  expect(screen.getByRole("textbox", { name: "受众" })).toHaveAccessibleDescription(/请输入一个值。/)
  expect(screen.getByRole("textbox", { name: "第二" })).toHaveAccessibleDescription("参数名称必须唯一。")
  expect(screen.getByRole("textbox", { name: "第一" })).not.toHaveAttribute("aria-invalid")
  view.rerender(
    card("zh-CN", [
      { ...rows[0], label: "受众", value: "New group" },
      { ...rows[2], label: "第二" },
    ]),
  )
  expect(screen.getByRole("textbox", { name: "受众" })).not.toHaveAttribute("aria-invalid")
  expect(screen.getByRole("textbox", { name: "第二" })).not.toHaveAttribute("aria-invalid")
  // Returning to the old contract must not revive invalidated errors.
  view.rerender(
    card("zh-CN", [
      { ...rows[0], label: "受众" },
      { ...rows[2], label: "第二" },
      { ...rows[1], label: "第一" },
    ]),
  )
  expect(screen.getByRole("textbox", { name: "受众" })).not.toHaveAttribute("aria-invalid")
  expect(screen.getByRole("textbox", { name: "第二" })).not.toHaveAttribute("aria-invalid")
  expect(decide).not.toHaveBeenCalled()
})

it("keeps a Chinese status query filtering the same trace when returning to English", () => {
  const spans = [
    { id: "one", name: "Read file", status: "complete" as const, startMs: 0, durationMs: 100 },
    { id: "two", name: "Run test", status: "error" as const, startMs: 100, durationMs: 1000 },
  ]
  const trace = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <RunTrace title="Trace" spans={spans} />
    </LimoLocaleProvider>
  )
  const view = render(trace("zh-CN"))
  fireEvent.change(screen.getByRole("searchbox", { name: "筛选跨度" }), { target: { value: "错误" } })
  expect(screen.getByRole("button", { name: "Run test 错误" })).toBeVisible()
  view.rerender(trace("en"))
  expect(screen.getByRole("searchbox", { name: "Filter spans" })).toHaveValue("错误")
  expect(screen.getByRole("status")).toHaveTextContent("1 of 2 spans")
  expect(screen.getByRole("button", { name: "Run test Error" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByRole("button", { name: "Read file Complete" })).not.toBeInTheDocument()
})

it("does not adopt an old unmodified fixture title as a user edit after locale switch", () => {
  const onEdit = vi.fn()
  const plan = (locale: LimoLocale, title: string) => (
    <LimoLocaleProvider locale={locale}>
      <AgentPlanEditor steps={[{ id: "summary", title }]} onEdit={onEdit} />
    </LimoLocaleProvider>
  )
  const view = render(plan("en", "Write a summary"))
  fireEvent.click(screen.getByRole("button", { name: "Edit Write a summary" }))
  view.rerender(plan("zh-CN", "撰写摘要"))
  expect(screen.getByRole("textbox", { name: "步骤标题" })).toHaveValue("Write a summary")
  fireEvent.click(screen.getByRole("button", { name: "保存步骤" }))
  expect(onEdit).not.toHaveBeenCalled()
  expect(screen.getByText("撰写摘要")).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "编辑 撰写摘要" }))
  fireEvent.change(screen.getByRole("textbox", { name: "步骤标题" }), { target: { value: "我的摘要" } })
  view.rerender(plan("en", "Write a summary"))
  expect(screen.getByRole("textbox", { name: "Step title" })).toHaveValue("我的摘要")
  fireEvent.click(screen.getByRole("button", { name: "Save step" }))
  expect(onEdit).toHaveBeenCalledExactlyOnceWith("summary", "我的摘要")
})
