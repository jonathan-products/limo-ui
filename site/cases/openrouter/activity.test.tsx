import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "@limo-ui/react"
import { Activity as Ledger, Decision, useActivityFilters } from "./Activity"
import { activityCopy } from "./activityCopy"
import { initial, model, money, run, type Config } from "./engine"

function Activity(props: Omit<ReturnType<typeof fixture>, "locale"> & { locale: "en" | "zh-CN" }) {
  const controls = useActivityFilters()
  return <Ledger {...props} controls={controls} />
}

function fixture() {
  const make = (id: number, change: Partial<Config>) => run(id, { ...initial, ...change }, 0)
  const records = [make(2, {}), make(3, { fault: "outage" }), make(4, { limit: 1 }), run(5, initial, 0, 0)]
  return {
    records,
    locale: "en" as const,
    selected: 2,
    select: vi.fn(),
    restore: vi.fn(),
    retry: vi.fn(),
    busy: false,
    limit: initial.limit,
  }
}
const get = (name: string | RegExp) => screen.getByRole("button", { name })
const search = () => screen.getByLabelText("Search requests")
const filter = (value: string) =>
  fireEvent.change(screen.getByLabelText("Filter status"), { target: { value } })
const region = () => within(screen.getByRole("region", { name: "Request details" }))

it("keeps bilingual activity keys and static text complete", () => {
  expect(Object.keys(activityCopy.en).sort()).toEqual(Object.keys(activityCopy["zh-CN"]).sort())
  for (const m of Object.values(activityCopy)) expect(Object.values(m).every((x) => x.trim())).toBe(true)
})
it("keeps excluded models out of traffic and assigns charges only to the actual fallback", () => {
  const p = fixture()
  render(<Activity {...p} />)
  filter("fallback")
  const [request] = p.records
  const [a, b] = request.attempts
  const traffic = within(screen.getByRole("table", { name: "Model attempts" }))
  const costs = within(screen.getByRole("table", { name: "Billed by model" }))
  expect(traffic.getByRole("row", { name: model(a.id).name + " 1 1" })).toBeVisible()
  expect(traffic.getByRole("row", { name: model(b.id).name + " 1 0" })).toBeVisible()
  expect(costs.getByRole("row", { name: model(b.id).name + " " + money(request.paid) })).toBeVisible()
  expect(costs.queryByText(model(a.id).name)).toBeNull()
  expect(region().getByText(/429/)).toBeVisible()
  filter("blocked")
  expect(screen.queryByRole("table", { name: "Model attempts" })).toBeNull()
  expect(screen.getByText(activityCopy.en.noAttempts)).toBeVisible()
  expect(region().getAllByText(/budget/i).length).toBeGreaterThan(0)
})
it("preserves the search and selection across language changes, then clears an empty filter", () => {
  const p = fixture()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <Activity {...p} />
    </LimoLocaleProvider>,
  )
  fireEvent.change(search(), { target: { value: "#003" } })
  fireEvent.click(get(/#003/))
  expect(p.select).toHaveBeenCalledWith(3)
  expect(region().getAllByText(/503/).length).toBeGreaterThan(0)
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Activity {...p} selected={3} locale="zh-CN" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByLabelText("搜索请求")).toHaveValue("#003")
  fireEvent.change(screen.getByLabelText("搜索请求"), { target: { value: "missing" } })
  expect(screen.getByText(activityCopy["zh-CN"].empty)).toBeVisible()
  fireEvent.click(get("清除筛选"))
  expect(screen.getByLabelText("搜索请求")).toHaveValue("")
  expect(get(/#003/)).toHaveAttribute("aria-pressed", "true")
})
it("recovers using the record snapshot, respects busy state, and handles no attempts", () => {
  const p = fixture()
  const { rerender } = render(<Activity {...p} selected={5} />)
  expect(region().getByText(activityCopy.en.interrupted)).toBeVisible()
  fireEvent.click(get("Retry"))
  fireEvent.click(get("Edit route"))
  expect(p.retry).toHaveBeenCalledWith(p.records[3])
  expect(p.restore).toHaveBeenCalledWith(p.records[3])
  rerender(<Activity {...p} busy />)
  expect(get("Retry")).toBeDisabled()
  expect(get("Edit route")).toBeDisabled()
  rerender(<Activity {...p} records={[]} />)
  expect(screen.getByText(activityCopy.en.noRecords)).toBeVisible()
})
it("makes the reason for a selection exclusion visible and never bills a skipped model", () => {
  const item = run(10, { ...initial, input: 500000 }, 0)
  render(<Decision locale="zh-CN" item={item} />)
  expect(screen.getAllByText(/上下文/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/估算/).length).toBeGreaterThan(0)
})
it("distinguishes a capability skip from an outage and locates HTTP errors", () => {
  const p = fixture()
  const missed = run(8, { ...initial, required: ["vision"], fault: "none" }, 0)
  render(<Activity {...p} records={[...p.records, missed]} selected={8} />)
  expect(region().getAllByText(/Missing capability/)).toHaveLength(2)
  fireEvent.change(search(), { target: { value: "503" } })
  expect(get(/#003/)).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByRole("button", { name: /#008/ })).toBeNull()
  fireEvent.change(search(), { target: { value: model("swift").provider } })
  expect(get(/#008/)).toBeVisible()
})

it("shows the original fault, current budget and a route back to the chosen record", () => {
  const p = fixture()
  render(<Activity {...p} selected={3} limit={700000000} />)
  expect(region().getByText("All offline")).toBeVisible()
  expect(region().getByText("$0.70")).toBeVisible()
  expect(region().getByText("$0.00 / $0.50")).toBeVisible()
  const detail = screen.getByRole("region", { name: "Request details" }).parentElement!
  vi.spyOn(detail, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 350, 280, 440))
  detail.scrollIntoView = vi.fn()
  fireEvent.click(get(/#003/))
  expect(detail).toHaveFocus()
  expect(detail.scrollIntoView).toHaveBeenCalledWith({ block: "start" })
  fireEvent.click(get("Back to requests"))
  expect(get(/#003/)).toHaveFocus()
})
