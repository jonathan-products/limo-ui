import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { BarChart, CodeBlock, FilterBuilder, RegionMap, DonutChart } from "../src"

it("keeps draft filter values and the active operator while replacing labels", () => {
  const props = {
    legend: "Conditions",
    fields: [{ id: "tool", label: "Tool" }],
    defaultValue: [{ field: "tool", operator: "contains" as const, value: "ferry" }],
  }
  const { rerender } = render(<FilterBuilder {...props} />)
  fireEvent.change(screen.getByLabelText("Filter 1 operator"), { target: { value: "equals" } })
  rerender(
    <FilterBuilder
      {...props}
      labels={{
        equals: "等于",
        rule: (n) => "规则" + n,
        field: (n) => "字段" + n,
        operator: (n) => "匹配" + n,
        value: (n) => "值" + n,
        remove: (n) => "移除" + n,
      }}
    />,
  )
  expect(screen.getByLabelText("匹配1")).toHaveDisplayValue("等于")
  expect(screen.getByLabelText("值1")).toHaveValue("ferry")
  expect(screen.getByRole("button", { name: "移除1" })).toBeVisible()
})
it("allows localized chart geometry and value disclosures", () => {
  const data = [{ label: "x", value: 31 }]
  const labels = {
    view: "查看数值",
    table: (name: string) => name + "数据",
    plot: (name: string) => name + "图表",
    item: "项目",
    value: "数值",
    empty: "暂无数据",
  }
  render(
    <>
      <BarChart data={data} label="用量" labels={labels} />
      <DonutChart data={data} label="占比" labels={labels} />
      <RegionMap viewBox="0 0 20 20" regions={[]} label="地区" labels={labels} />
    </>,
  )
  expect(screen.getByRole("group", { name: "用量图表" })).toBeVisible()
  expect(screen.getByRole("group", { name: "占比图表" })).toBeVisible()
  expect(screen.getByText("暂无数据")).toBeVisible()
  fireEvent.click(screen.getAllByText("查看数值")[0])
  expect(screen.getByRole("table", { name: "用量数据" })).toHaveTextContent("项目数值")
})
it("announces copy results with the caller's labels", async () => {
  render(
    <CodeBlock
      code="{}"
      labels={{ code: "事件数据", copied: "复制成功", error: "复制失败" }}
      copyLabel="复制事件"
      onCopy={async () => {}}
    />,
  )
  expect(screen.getByLabelText("事件数据")).toHaveTextContent("{}")
  fireEvent.click(screen.getByRole("button", { name: "复制事件" }))
  expect(await screen.findByText("复制成功")).toBeInTheDocument()
})
