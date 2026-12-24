import { expect, it } from "vitest"
import { initial, base, visible, update, step, check, groupRows, type Story } from "./model"
it("filters, orders and regroups the same stories", () => {
  const subset = visible(initial.rows, {
    ...base,
    stage: "review",
    rules: [{ field: "owner", operator: "equals", value: "NIA" }],
  })
  expect(subset.map((s) => s.id)).toEqual(["p1"])
  expect(groupRows(initial.rows, "owner")).toHaveLength(4)
  expect(visible(initial.rows, { ...base, channel: "audio" }).every((s) => s.channel === "audio")).toBe(
    true,
  )
  expect(visible(initial.rows, { ...base, sort: { column: "date", direction: "descending" } })[0].id).toBe(
    "p16",
  )
})
it("commits multiple edits as one transaction with redo and branching history", () => {
  const bulk = update(initial, ["p1", "p2"], { stage: "ready", owner: "Sam" })
  expect(bulk.rows.slice(0, 2).every((s) => s.owner === "Sam" && s.stage === "ready")).toBe(true)
  expect(bulk.past).toHaveLength(1)
  const previous = step(bulk, "undo")
  expect(previous.rows).toEqual(initial.rows)
  expect(step(previous, "redo").rows).toEqual(bulk.rows)
  const next = update(previous, ["p3"], { title: "Test" })
  expect(step(next, "redo")).toBe(next)
  expect(step(initial, "undo")).toBe(initial)
})
it("rejects malformed dates, blank titles and stale batches without partial writes", () => {
  expect(update(initial, ["p1", "missing"], { stage: "draft" })).toBe(initial)
  expect(update(initial, ["p1", "p2"], { title: "  " })).toBe(initial)
  expect(update(initial, ["p1"], { stage: "wrong" as never })).toBe(initial)
  expect(update(initial, ["p1"], { date: "2027-02-29" })).toBe(initial)
  expect(update(initial, ["p1"], { title: "  " + initial.rows[0].title })).toBe(initial)
  expect(check({ ...initial.rows[0], date: "" })).toBe("badDate")
  expect(check({ ...initial.rows[0], title: "a".repeat(81) })).toBe("badTitle")
})
it("adds a record with stable identity and reverts it", () => {
  const row: Story = { ...initial.rows[0], id: "", title: " The harbor " }
  const next = update(initial, [], row)
  expect(next.rows).toHaveLength(17)
  expect(next.rows[0]).toMatchObject({ title: "The harbor", id: "p17" })
  expect(step(next, "undo").rows).toEqual(initial.rows)
})
it("combines text predicates and ignores empty conditions", () => {
  const rules = [
    { field: "owner", operator: "not-equals", value: "Nia" },
    { field: "title", operator: "contains", value: "" },
  ] as const
  expect(visible(initial.rows, { ...base, rules })).toHaveLength(12)
  expect(visible(initial.rows, { ...base, search: "lighthouse" })).toHaveLength(1)
})
