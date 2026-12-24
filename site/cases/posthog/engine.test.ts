import { expect, it } from "vitest"
import { analyze, initial, person, prior, steps, type Person, type Query, type Step } from "./engine"

const q = (changes: Partial<Query> = {}): Query => ({ ...initial, ...changes })
type EventPoint = [Step | "edit", number]
function visitor(id: string, day: string, ...points: EventPoint[]): Person {
  const start = Date.parse(day + "T00:00:00Z")
  return {
    id,
    device: "desktop",
    channel: "organic",
    plan: "solo",
    events: points.map(([step, hour]) => ({ step, at: new Date(start + hour * 3600000).toISOString() })),
  }
}

it("uses inclusive UTC calendar periods and preserves all non-date filters", () => {
  const query = q({ device: "mobile", window: 1, channel: "referral" })
  expect(prior(query, "previous-period")).toEqual({ ...query, from: "2026-04-06", to: "2026-05-03" })
  expect(prior(query, "previous-year")).toEqual({ ...query, from: "2025-05-04", to: "2025-05-31" })
  expect(prior(query, "off")).toBeNull()
  expect(prior(q({ from: "2026-04-01" }), "previous-period")).toMatchObject({
    from: "2026-01-30",
    to: "2026-03-31",
  })
  expect(prior(q({ from: "2026-05-31" }), "previous-period")).toMatchObject({
    from: "2026-05-30",
    to: "2026-05-30",
  })
  expect(prior(q({ from: "2024-02-29", to: "2024-02-29" }), "previous-year")).toMatchObject({
    from: "2023-02-28",
    to: "2023-02-28",
  })
})

it("counts a person once per ordered step, tolerates unrelated events and uses elapsed time from first signup", () => {
  const a = visitor(
    "a",
    initial.from,
    ["signup", 1],
    ["upload", 2],
    ["edit", 3],
    ["show", 4],
    ["show", 5],
    ["upload", 6],
    ["publish", 25],
  )
  const b = visitor(
    "b",
    initial.to,
    ["signup", 23],
    ["show", 24],
    ["signup", 45],
    ["upload", 47],
    ["publish", 47.01],
  )
  const c = visitor("c", initial.from, ["show", 1], ["signup", 2], ["publish", 4])
  const d = visitor("d", initial.from, ["edit", 2])
  const report = analyze(q({ window: 1 }), [a, b, c, d])
  expect(report.people).toEqual([["a", "b", "c"], ["a", "b"], ["a", "b"], ["a"]])
  expect(report.counts).toEqual([3, 2, 2, 1])
  expect(report.medianHours).toEqual([0, 2, 14.5, 24])
  expect(analyze(initial, [b]).medianHours[3]).toBeCloseTo(24.01)
})

it("omits signups outside the range even when they repeat or convert inside it", () => {
  const early = visitor("a", "2026-05-03", ["signup", 23], ["signup", 24], ["show", 25])
  const late = visitor("b", "2026-06-01", ["signup", 0])
  expect(analyze(initial, [early, late])).toEqual({
    counts: [0, 0, 0, 0],
    medianHours: [null, null, null, null],
    people: [[], [], [], []],
    cohorts: [],
  })
})

it("groups exact return weeks by registration day, distinguishing observed zero and unobserved time", () => {
  const a = visitor(
    "a",
    initial.from,
    ["signup", 21],
    ["edit", 167],
    ["edit", 168],
    ["edit", 335],
    ["edit", 336],
    ["edit", 672],
  )
  const b = visitor("b", "2026-05-10", ["signup", 5], ["show", 168], ["edit", 336])
  const c = visitor("c", "2026-05-11", ["signup", 3], ["edit", 168])
  const d = visitor("d", "2026-05-25", ["signup", 7], ["edit", 168])
  const result = analyze(initial, [a, b, c, d])
  expect(result.cohorts[0]).toEqual({
    from: "2026-05-04",
    to: "2026-05-10",
    size: 2,
    ids: ["a", "b"],
    values: [1, 2, 0, null],
    members: [["a"], ["a", "b"], [], null],
  })
  expect(result.cohorts[1].values).toEqual([1, 0, null, null])
  expect(result.cohorts.at(-1)).toMatchObject({
    from: "2026-05-25",
    size: 1,
    values: [null, null, null, null],
  })
  expect(analyze(q({ to: "2026-05-04" }), [a]).cohorts[0]).toMatchObject({
    to: "2026-05-04",
    values: [1, 1, 0, 1],
  })
  expect(analyze(q({ from: "2026-05-25", to: "2026-05-25" }), [d]).cohorts[0].values[0]).toBe(1)
})

it("rejects invalid calendar days and unsupported conversion windows", () => {
  for (const changes of [
    { from: "2026-04-31" },
    { to: "2026-05-03" },
    { to: "" },
    { window: 0 as Query["window"] },
  ]) {
    expect(() => analyze(q(changes))).toThrow(RangeError)
  }
  expect(() => person("missing")).toThrow(RangeError)
})

it("uses deterministic fictional people and makes the funnel and return counts auditable", () => {
  const report = analyze(initial)
  expect(report).toEqual(analyze(initial))
  expect(steps).toEqual(["signup", "show", "upload", "publish"])
  expect(report.counts[0]).toBeGreaterThan(500)
  expect(report.counts[3]).toBeGreaterThan(50)
  expect(report.cohorts.map((row) => row.size).reduce((a, b) => a + b, 0)).toBe(report.counts[0])
  report.people.forEach((ids, i) => {
    expect(new Set(ids).size).toBe(report.counts[i])
    if (i) expect(ids.every((id) => report.people[i - 1].includes(id))).toBe(true)
    expect(person(ids[0]).events.map((e) => e.step)).toContain(steps[i])
  })
  for (const row of report.cohorts) {
    row.members.forEach((ids, i) => expect(ids?.length ?? null).toBe(row.values[i]))
  }
  const sample = person(report.people[3][0])
  expect(person(sample.id)).toEqual(sample)
  expect(person(sample.id).events).not.toBe(sample.events)
  expect(
    sample.events.every(
      (event, i) => event.at < "2026-06-08" && (!i || event.at >= sample.events[i - 1].at),
    ),
  ).toBe(true)
  expect(analyze(q({ window: 1 })).counts[3]).toBeLessThan(analyze(q({ window: 3 })).counts[3])
  expect(analyze(q({ window: 3 })).counts[3]).toBeLessThan(report.counts[3])
  expect(analyze(q({ window: 1 })).cohorts).toEqual(report.cohorts)
})

it("partitions each supported period across device, acquisition channel and plan", () => {
  const all = q({ from: "2026-04-01" })
  for (const query of [all, prior(all, "previous-period")!, prior(all, "previous-year")!]) {
    const total = analyze(query)
    const groups = (["desktop", "mobile"] as const).flatMap((device) =>
      (["campaign", "organic", "referral"] as const).flatMap((channel) =>
        (["solo", "studio"] as const).map((plan) => {
          const result = analyze({ ...query, device, channel, plan })
          if (device === "mobile" && plan === "studio") expect(result.cohorts).toEqual([])
          else {
            expect(result.counts[0]).toBeGreaterThan(0)
            expect(person(result.people[0][0])).toMatchObject({ device, channel, plan })
          }
          return result
        }),
      ),
    )
    expect(groups.flatMap((g) => g.people[0]).sort()).toEqual([...total.people[0]].sort())
    expect(groups.reduce((acc, g) => acc + g.counts[3], 0)).toEqual(total.counts[3])
  }
})

it("merges repeated person records and orders events by timestamp before matching", () => {
  const left = visitor("a", initial.from, ["upload", 6], ["signup", 2], ["show", 3])
  const right = visitor("a", initial.from, ["publish", 7], ["signup", 2], ["edit", 240])
  const report = analyze(initial, [left, right])
  expect(report.counts).toEqual([1, 1, 1, 1])
  expect(report.cohorts[0].members[0]).toEqual(["a"])
  expect(left.events[0].step).toBe("upload")
})

it("rejects unknown segment selections instead of silently returning empty rows", () => {
  for (const key of ["device", "plan", "channel"]) {
    expect(() => analyze({ ...initial, [key]: "unknown" })).toThrow(RangeError)
  }
})
