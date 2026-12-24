import { expect, it } from "vitest"
import { changes, generate, parseDesign, restore, seed, type Revision } from "./model"

const [first, current] = seed

function build(prompt: string, base = current, id = "v3") {
  const result = generate(base, prompt, id)
  if (typeof result === "string") throw new Error(result)
  return result
}

it("starts with two related store dashboards and compares only edited fields", () => {
  expect(first).toMatchObject({
    id: "v1",
    design: {
      title: "Store overview",
      accent: "blue",
      days: 14,
      chart: "line",
      orders: false,
      compact: false,
    },
  })
  expect(current).toMatchObject({ id: "v2", base: first.id, design: { days: 30, orders: true } })
  expect(changes(first.design, current.design)).toEqual([
    { label: "Recent orders", before: "Hidden", after: "Shown" },
    { label: "Date range", before: "14 days", after: "30 days" },
  ])
  expect(build(current.prompt, first).design).toEqual(current.design)
})

it.each([
  ["Use violet bars", { accent: "violet", chart: "bars" }],
  ["Make it compact", { compact: true }],
  ["Show the last 7 days", { days: 7 }],
  ["Hide recent orders", { orders: false }],
  ['Rename to "North coast"', { title: "North coast" }],
  ["Use a 14-day bar chart in teal", { days: 14, chart: "bars", accent: "teal" }],
  [
    "显示最近 7 天，隐藏订单，改为紧凑的橙色柱状图",
    { days: 7, orders: false, compact: true, chart: "bars", accent: "orange" },
  ],
  ["重命名为“蓝色柱状图 14 天”，用紫色", { title: "蓝色柱状图 14 天", accent: "violet" }],
  ["Change blue to orange", { accent: "orange" }],
] as const)("updates only the requested properties for %s", (prompt, patch) => {
  const actual = build(prompt)
  expect(actual).toMatchObject({ id: "v3", base: "v2", prompt, design: { ...current.design, ...patch } })
  expect(actual.summary.length).toBeGreaterThan(0)
})

it("builds a fresh template and can edit a restored snapshot without mutating its source", () => {
  const v3 = build("Create a store dashboard with violet bars")
  expect(v3.design).toEqual({ ...first.design, accent: "violet", chart: "bars" })
  const snapshot = structuredClone(v3)
  const v4 = restore(v3, "v4")
  expect(v4).toMatchObject({ id: "v4", base: "v3", design: snapshot.design })
  expect(v4.design).not.toBe(v3.design)
  const v5 = build("Switch to a blue line chart and add recent orders for 30 days", v4, "v5")
  expect(v5.design).toEqual(current.design)
  expect(v3).toEqual(snapshot)
  expect(changes(v3.design, v4.design)).toEqual([])
})

it("can undo each change with a follow-up prompt, including quoted title text", () => {
  const v3 = build("标题改为「海岸」，用青色柱形图，改紧凑，移除最近订单，近14天")
  expect(changes(current.design, v3.design).map((c) => c.label)).toEqual([
    "Title",
    "Accent",
    "Chart",
    "Recent orders",
    "Density",
    "Date range",
  ])
  expect(build('Rename to "Store overview", blue line, spacious, 30 days, show orders', v3).design).toEqual(
    current.design,
  )
  expect(build("改回蓝色折线图，宽松布局，显示最近订单，30天", v3).design).toEqual({
    ...current.design,
    title: "海岸",
  })
})

it.each([
  ["", /try/i],
  ["Deploy this app to the cloud", /try/i],
  ["Use a blue line chart", /already/i],
  ["Show 37 days and teal bars", /7, 14/i],
  ['Rename to ""', /title/i],
  ['Rename to "' + "x".repeat(100) + '"', /title/i],
  ["<script>window.alert('teal')</script>", /text/i],
  ["x".repeat(5000), /shorter/i],
])("rejects invalid or unchanged requests %#", (message, error) => {
  const untouched: Revision = structuredClone(current)
  expect(generate(current, message, "v3")).toMatch(error)
  expect(current).toEqual(untouched)
})

it("understands changes from an old date range, natural order phrases and a named dashboard", () => {
  const named = build('Create a dashboard called "Coast" with teal bars and a recent orders table')
  expect(named.design).toEqual({
    ...first.design,
    title: "Coast",
    accent: "teal",
    chart: "bars",
    orders: true,
  })
  expect(build("Change from 30 days to 7 days").design.days).toBe(7)
  expect(build("Add a recent orders table", first).design.orders).toBe(true)
  expect(build("生成一个橙色看板，加上最近的订单").design).toEqual({
    ...first.design,
    accent: "orange",
    orders: true,
  })
  expect(build("Use a compact layout with a line chart and no orders").design.orders).toBe(false)
  expect(generate(current, "Send the orders by email", "v3")).toMatch(/try/i)
})

it("accepts only the template fields and exact, bounded values", () => {
  const valid = current.design
  expect(parseDesign(JSON.stringify(valid))).toEqual(valid)
  for (const value of [
    null,
    [],
    { ...valid, title: " " },
    { ...valid, accent: "red" },
    { ...valid, chart: "area" },
    { ...valid, days: 0 },
    { ...valid, compact: 1 },
    { ...valid, orders: "true" },
    { ...valid, html: "<div>" },
  ]) {
    expect(typeof parseDesign(JSON.stringify(value))).toBe("string")
  }
  expect(parseDesign(" ".repeat(2049))).toMatch(/2,048/)
})
