import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  ApprovalInbox,
  ClarificationRequest,
  EvaluationResults,
  ModelTraffic,
  StructuredOutputViewer,
  TraceFlameGraph,
  type LimoLocale,
} from "@limo-ui/react"
import { LimoLocaleProvider } from "../src/locale"

it("keeps an approval request and its edited argument visible after changing language with an active search", () => {
  const onDecision = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <ApprovalInbox
        requests={[
          {
            id: "brief",
            tool: locale === "en" ? "Publish weekly brief" : "发布每周简报",
            searchAliases: ["Publish weekly brief", "发布每周简报"],
            risk: "low",
            allowEdit: true,
            arguments: [
              {
                name: "audience",
                type: "text",
                label: locale === "en" ? "Audience" : "受众",
                value: "Workspace members",
                required: true,
              },
            ],
          },
        ]}
        onDecision={onDecision}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.change(screen.getByRole("searchbox", { name: "Search approval requests" }), {
    target: { value: "weekly" },
  })
  fireEvent.change(screen.getByRole("textbox", { name: "Audience" }), { target: { value: "Reviewers" } })
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("searchbox", { name: "搜索审批请求" })).toHaveValue("weekly")
  expect(screen.getByRole("textbox", { name: "受众" })).toHaveValue("Reviewers")
  expect(screen.getByRole("button", { name: "批准修改" })).toBeVisible()
  expect(onDecision).not.toHaveBeenCalled()
})

it("translates a clarification question without dropping its canonical answer or changing its payload", () => {
  const onSubmitAnswers = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <ClarificationRequest
        questions={[
          {
            id: "store",
            question: "Where should sessions live?",
            displayQuestion: locale === "en" ? "Where should sessions live?" : "会话应存储在哪里？",
            options: [{ id: "db", label: locale === "en" ? "Database" : "数据库" }],
            allowCustom: true,
          },
        ]}
        onSubmitAnswers={onSubmitAnswers}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("radio", { name: "Other…" }))
  fireEvent.change(screen.getByRole("textbox", { name: "Custom answer" }), {
    target: { value: "Host answer" },
  })
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("group", { name: "会话应存储在哪里？" })).toBeVisible()
  expect(screen.getByRole("textbox", { name: "自定义回答" })).toHaveValue("Host answer")
  fireEvent.click(screen.getByRole("button", { name: "提交回答" }))
  expect(onSubmitAnswers).toHaveBeenCalledWith({ store: { optionIds: [], custom: "Host answer" } })
})

it("localizes operation summaries and keeps the evaluation filter intact", () => {
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <EvaluationResults
        results={[
          { id: "ok", label: "Host passed case", status: "passed" },
          { id: "fail", label: "Host failed case", status: "failed" },
        ]}
      />
      <ModelTraffic models={[{ id: "model", label: "Host model", requests: 20, errors: 1 }]} />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("checkbox", { name: "Show failed cases only" }))
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("checkbox", { name: "仅显示失败用例" })).toBeChecked()
  expect(screen.queryByText("Host passed case")).not.toBeInTheDocument()
  expect(screen.getByRole("status")).toHaveTextContent("1 通过 · 1 失败 · 0 跳过")
  expect(screen.getByRole("columnheader", { name: "请求数" })).toBeVisible()
  expect(screen.getByRole("row", { name: "Host model 20 1" })).toBeVisible()
})

it("translates structured display markers and trace labels without changing code or selected spans", () => {
  const value = { raw: "keep me", nested: { key: true } }
  const onSelect = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <StructuredOutputViewer value={value} label="Payload" maxDepth={1} />
      <TraceFlameGraph
        label="Host trace"
        spans={[{ id: "a", label: "Read", start: 1, duration: 2 }]}
        onSelect={onSelect}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("button", { name: "Read, 2 ms" }))
  view.rerender(make("zh-CN"))
  expect(within(screen.getByRole("region", { name: "Payload" })).getByText('"keep me"')).toBeVisible()
  expect(screen.getByText("[深度上限]")).toBeVisible()
  expect(screen.getByRole("button", { name: "Read，2 毫秒" })).toHaveAttribute("aria-pressed", "true")
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("a")
})
