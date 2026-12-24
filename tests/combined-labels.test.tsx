import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import {
  BarChart,
  CodeBlock,
  FilterBuilder,
  LimoLocaleProvider,
  RunTrace,
  TraceFlameGraph,
} from "@limo-ui/react"

it("keeps trace aliases and explicit labels while translating the remaining controls in place", () => {
  const view = (locale: "en" | "zh-CN") => (
    <LimoLocaleProvider locale={locale}>
      <RunTrace
        title="Pipeline"
        spans={[
          { id: "r", name: "Cache", status: "error", startMs: 2, durationMs: 10, keywords: ["miss"] },
          { id: "s", name: "Upload", status: "running", startMs: 12, durationMs: 10 },
        ]}
        labels={{ status: { error: "Expired" } }}
      />
      <TraceFlameGraph
        label="Pipeline"
        spans={[{ id: "r", label: "Cache", start: 2, duration: 10 }]}
        labels={{ viewSpans: "Inspect" }}
      />
    </LimoLocaleProvider>
  )
  const { rerender } = render(view("en"))
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "miss" } })
  rerender(view("zh-CN"))
  expect(screen.getByRole("searchbox", { name: "筛选跨度" })).toHaveValue("miss")
  expect(screen.getByRole("button", { name: "Cache Expired" })).toBeVisible()
  expect(screen.queryByText("Upload")).toBeNull()
  fireEvent.click(screen.getByText("Inspect"))
  expect(screen.getByRole("table", { name: "Pipeline 耗时" })).toHaveTextContent("时长（毫秒）")
})

it("uses partial caller overrides without replacing localized chart, filter and code defaults", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <BarChart data={[{ label: "Cache", value: 2 }]} label="CPU" labels={{ item: "Node" }} />
      <FilterBuilder
        fields={[{ id: "task", label: "Task" }]}
        defaultValue={[{ field: "task", operator: "equals", value: "fetch" }]}
        legend="Filter"
        labels={{ equals: "Is" }}
      />
      <CodeBlock code="{}" labels={{ code: "Request body" }} />
    </LimoLocaleProvider>,
  )
  fireEvent.click(screen.getByText("查看数值"))
  expect(screen.getByRole("table", { name: "CPU数值表" })).toHaveTextContent("Node数值")
  expect(screen.getByLabelText("筛选条件 1 运算符")).toHaveDisplayValue("Is")
  expect(screen.getByLabelText("筛选条件 1 值")).toHaveValue("fetch")
  expect(screen.getByLabelText("Request body")).toHaveTextContent("{}")
  expect(screen.getByRole("button", { name: "复制代码" })).toBeVisible()
})
