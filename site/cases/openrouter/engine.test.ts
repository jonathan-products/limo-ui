import { expect, it } from "vitest"
import {
  excluded,
  initial,
  model,
  models,
  money,
  ordered,
  price,
  route,
  run,
  seed,
  sum,
  type Config,
  type ModelId,
  type RecordItem,
} from "./engine"

const config = (overrides: Partial<Config> = {}): Config => ({ ...initial, ...overrides })

it("prices both directions in integer nanodollars and formats tiny and whole amounts", () => {
  expect(price("slate", initial)).toBe(15_000_000)
  expect(price("swift", initial)).toBe(3_000_000)
  expect(price("swift", config({ input: 1, output: 1 }))).toBe(750)
  expect(price("prism", initial)).toBe(50_000_000)
  expect(money(0)).toBe("$0.00")
  expect(money(1)).toBe("$0.000000001")
  expect(money(750)).toBe("$0.00000075")
  expect(money(500_000_000)).toBe("$0.50")
  expect(money(1_500_010_000)).toBe("$1.50001")
  expect(money(-23)).toBe("−$0.000000023")
  expect(money(NaN)).toBe("—")
})

it("reorders a copy of the queue and removes duplicates without touching manual priorities", () => {
  const priority = config({ queue: ["slate", "swift", "prism", "swift"] })
  expect(ordered(priority)).toEqual(["slate", "swift", "prism"])
  expect(ordered({ ...priority, sort: "cost" })).toEqual(["swift", "slate", "prism"])
  expect(ordered({ ...priority, sort: "speed" })).toEqual(["prism", "swift", "slate"])
  expect(priority.queue).toEqual(["slate", "swift", "prism", "swift"])
  expect(models.map((x) => model(x.id))).toEqual(models)
  expect(new Set(models.map((m) => m.id)).size).toBe(6)
})

it("records one rate limit then charges only the successful fallback", () => {
  const entry = run(9, initial, 123)
  expect(entry).toMatchObject({ id: 9, spentBefore: 123, status: "success", paid: 3_000_000 })
  expect(entry.attempts.map((a) => [a.id, a.outcome, a.estimate])).toEqual([
    ["slate", "rate", 15_000_000],
    ["swift", "ok", 3_000_000],
  ])
  expect(entry.elapsed).toBe(entry.attempts[0].elapsed + model("swift").latency)
  expect(route(config({ fault: "none" }), 0)).toHaveLength(1)
  expect(run(10, config({ fallback: false }), 0)).toMatchObject({
    status: "failed",
    paid: 0,
    attempts: [{ id: "slate", outcome: "rate" }],
  })
  expect(run(11, config({ fault: "outage" }), 0)).toMatchObject({
    status: "failed",
    paid: 0,
    attempts: initial.queue.map((id) => ({ id, outcome: "outage" })),
  })
})

it("checks all abilities and includes both directions in the context length", () => {
  const maximum = model("swift").context
  const full = config({ input: maximum - 1, output: 1 })
  expect(excluded("swift", full, 0)).toBeNull()
  expect(excluded("swift", { ...full, output: 2 }, 0)).toBe("context")
  expect(excluded("swift", config({ required: ["json", "vision"] }), 0)).toBe("unsupported")
  expect(excluded("prism", config({ required: ["json", "vision"] }), 0)).toBeNull()
  const denied = config({ required: ["vision", "reason"] })
  expect(run(1, denied, 0)).toMatchObject({ status: "blocked", elapsed: 0, paid: 0 })
  expect(run(1, config({ queue: [] }), 0)).toMatchObject({ status: "blocked", attempts: [] })
})

it("does not consume a fault when skipping unavailable models", () => {
  const sample = config({ queue: ["cove", "slate", "swift", "prism"], required: ["json"] })
  const result = route(sample, 0)
  expect(result.map((x) => x.outcome)).toEqual(["unsupported", "rate", "ok"])
  expect(result[0].elapsed).toBe(0)
  expect(run(1, { ...sample, fallback: false }, 0)).toMatchObject({
    status: "blocked",
    attempts: [{ id: "cove", outcome: "unsupported" }],
  })
  expect(run(1, config({ queue: ["slate", "cove"] }), 0).status).toBe("failed")
})

it("respects exact budget equality, downshifts, and never spends a nanodollar over the cap", () => {
  const budget = config({ limit: 3_000_100, fault: "none" })
  expect(route(budget, 100).map((x) => x.outcome)).toEqual(["budget", "ok"])
  expect(run(5, budget, 101)).toMatchObject({ status: "blocked", paid: 0 })
  expect(excluded("swift", budget, 100)).toBeNull()
  expect(excluded("swift", budget, 101)).toBe("budget")
  expect(excluded("swift", budget, budget.limit + 1)).toBe("budget")
})

it("retains only completed evidence on stop and isolates every request snapshot", () => {
  const current = config({ queue: [...initial.queue], required: [...initial.required] })
  expect(run(2, current, 0, 0)).toMatchObject({ status: "stopped", attempts: [], elapsed: 0, paid: 0 })
  const first = run(3, current, 0, 1)
  expect(first).toMatchObject({ status: "stopped", attempts: [{ outcome: "rate" }], paid: 0 })
  expect(first.elapsed).toBe(first.attempts[0].elapsed)
  expect(first.config).not.toBe(current)
  expect(first.config.queue).not.toBe(current.queue)
  expect(first.config.required).not.toBe(current.required)
  expect(run(4, current, 0, 2).status).toBe("success")
})

it("never invents charges or free model calls for invalid inputs", () => {
  expect(() => model("missing" as ModelId)).toThrow(RangeError)
  expect(price("swift", config({ input: -1 }))).toBe(0)
  expect(price("swift", config({ output: Number.MAX_SAFE_INTEGER }))).toBe(0)
  for (const bad of [NaN, Infinity, -1, 0, 0.5, Number.MAX_SAFE_INTEGER]) {
    expect(excluded("swift", config({ input: bad }), 0)).toBe("context")
    expect(excluded("swift", config({ output: bad }), 0)).toBe("context")
  }
  for (const bad of [NaN, Infinity, -1, 0.5]) {
    expect(excluded("swift", config({ limit: bad }), 0)).toBe("budget")
    expect(excluded("swift", initial, bad)).toBe("budget")
  }
})

it("replays the fixed activity history with an exact running ledger", () => {
  const records = seed()
  expect(records.length).toBeGreaterThanOrEqual(10)
  expect(records.length).toBeLessThanOrEqual(15)
  expect(new Set(records.map((record) => record.status))).toEqual(new Set(["failed", "success", "blocked"]))
  expect(sum(records)).toBeGreaterThan(initial.limit * 0.2)
  expect(sum(records)).toBeLessThan(initial.limit * 0.4)
  expect(money(sum([]))).toBe("$0.00")
  records.forEach((item: RecordItem, index: number) => {
    expect(item.id).toBe(index + 1)
    expect(item.spentBefore + item.paid).toBeLessThanOrEqual(item.config.limit)
    expect(run(item.id, item.config, sum(records.slice(0, index)))).toEqual(item)
  })
  expect(seed()).toEqual(records)
})
