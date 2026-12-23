import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  AgentNetwork,
  WorkflowCanvas,
  GeneratedImageGallery,
  GeneratedImageReveal,
  KnowledgeBaseBrowser,
  ToolApproval,
  type LimoLocale,
} from "@limo-ui/react"
import { LimoLocaleProvider } from "../src/locale"

it("relabels the agent network while retaining the selected agent and handoff identities", () => {
  const onActiveAgentChange = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <AgentNetwork
        agents={[
          { id: "a", name: "Host A", status: "complete" },
          { id: "b", name: "Host B", status: "waiting" },
        ]}
        handoffs={[{ id: "one", from: "a", to: "b", label: "Host handoff" }]}
        onActiveAgentChange={onActiveAgentChange}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("button", { name: "Host B Waiting" }))
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("button", { name: "Host B 等待中" })).toHaveAttribute("aria-pressed", "true")
  expect(within(screen.getByRole("region", { name: "智能体详情" })).getByText("Host handoff")).toBeVisible()
  expect(onActiveAgentChange).toHaveBeenCalledExactlyOnceWith("b")
})

it("keeps a workflow's selected source and target across a language switch", () => {
  const connect = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <WorkflowCanvas
        nodes={[
          { id: "a", label: "Host A", x: 20, y: 20 },
          { id: "b", label: "Host B", x: 60, y: 60 },
        ]}
        edges={[]}
        onConnect={connect}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("button", { name: "Host A" }))
  fireEvent.change(screen.getByRole("combobox", { name: "Connect to" }), { target: { value: "b" } })
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("combobox", { name: "连接至" })).toHaveValue("b")
  fireEvent.click(screen.getByRole("button", { name: "连接节点" }))
  expect(connect).toHaveBeenCalledExactlyOnceWith("a", "b")
})

it("keeps the image choice while changing built-in gallery and error labels", () => {
  const images = [
    { id: "one", title: "Host one", alt: "First", src: "./one.jpg" },
    { id: "two", title: "Host two", alt: "Second", src: "./two.jpg" },
  ]
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <GeneratedImageGallery label="Gallery" images={images} />
      <GeneratedImageReveal status="error" alt="Failed image" />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.click(screen.getByRole("button", { name: "Host two" }))
  view.rerender(make("zh-CN"))
  const options = screen.getByRole("group", { name: "图片选项" })
  expect(within(options).getByRole("button", { name: "Host two" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByText("图片不可用")).toBeVisible()
})

it("distinguishes stable knowledge collection identity from presentation while preserving the filter and query", () => {
  const select = vi.fn()
  const make = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <KnowledgeBaseBrowser
        label="Host knowledge"
        documents={[
          {
            id: "a",
            title: locale === "en" ? "Motion guide" : "动效指南",
            collection: "design",
            collectionLabel: locale === "en" ? "Design" : "设计",
            searchAliases: ["Motion guide", "动效指南"],
          },
          {
            id: "b",
            title: "Other",
            collection: "operations",
            collectionLabel: locale === "en" ? "Operations" : "运营",
          },
        ]}
        onSelect={select}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "design" } })
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Motion" } })
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("combobox")).toHaveValue("design")
  expect(screen.getByRole("searchbox")).toHaveValue("Motion")
  expect(screen.queryByRole("button", { name: "Other" })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "动效指南" }))
  expect(select).toHaveBeenCalledWith(
    expect.objectContaining({ id: "a", collection: "design", collectionLabel: "设计" }),
  )
})

it("only formats explicitly opted-in host errors; locale changes can reformat a stored code", async () => {
  const request = { id: "one", tool: "Host", risk: "low" as const }
  const onDecision = vi.fn().mockResolvedValue({ error: "sample-error" })
  const formatError = (locale: LimoLocale) => (error: string) =>
    error === "sample-error" ? (locale === "zh-CN" ? "示例错误" : "Sample error") : error
  const make = (locale: LimoLocale, format = true) => (
    <LimoLocaleProvider locale={locale}>
      <ToolApproval
        request={request}
        onDecision={onDecision}
        formatError={format ? formatError(locale) : undefined}
      />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Approve" }))
  })
  expect(screen.getByRole("alert")).toHaveTextContent("Sample error")
  view.rerender(make("zh-CN"))
  expect(screen.getByRole("alert")).toHaveTextContent("示例错误")
  view.rerender(make("zh-CN", false))
  expect(screen.getByRole("alert")).toHaveTextContent("sample-error")
  onDecision.mockRejectedValueOnce(new Error("private"))
  const formatter = vi.fn(() => "Wrong translated error")
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ToolApproval request={request} onDecision={onDecision} formatError={formatter} />
    </LimoLocaleProvider>,
  )
  formatter.mockClear()
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "批准" }))
  })
  expect(screen.getByRole("alert")).toHaveTextContent("无法提交决定，请重试。")
  expect(formatter).not.toHaveBeenCalled()
})
