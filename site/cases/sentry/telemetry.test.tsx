import { it, expect } from "vitest"
import { initial, reducer, collect, bins, signature, scoped, users, now, type RangeKey } from "./telemetry"
it("groups equal fingerprints across releases and keeps separate TypeErrors distinct", () => {
  const s = initial()
  const groups = collect(s.events)
  expect(groups.length).toBe(6)
  const first = groups[0]
  expect(first.issue.id).toBe("BOX-184")
  expect(new Set(first.events.map(signature)).size).toBe(1)
  expect([...new Set(first.events.map((e) => e.release))]).toEqual(["4.8.0", "4.7.1"])
  expect(users(first.events)).toBeLessThan(first.events.length)
  expect(groups.filter((g) => g.issue.type === "TypeError")).toHaveLength(2)
})
it.each(["1h", "24h", "7d"] as RangeKey[])(
  "keeps the full inclusive end and excludes the lower edge for %s",
  (range) => {
    const s = initial()
    const rows = scoped(s.events, range, "all", now)
    const chart = bins(rows, range, now)
    expect(chart.reduce((n, b) => n + b.value, 0)).toEqual(rows.length)
    expect(
      chart
        .flatMap((b) => b.rows)
        .map((e) => e.id)
        .sort(),
    ).toEqual(rows.map((e) => e.id).sort())
    const sample = rows[0]
    const at = chart[0].start
    expect(
      scoped(
        [
          { ...sample, time: at },
          { ...sample, time: at - 1 },
          { ...sample, time: now },
          { ...sample, time: now + 1 },
        ],
        range,
        "all",
        now,
      ),
    ).toHaveLength(2)
  },
)
it("isolates assignees and reopens a resolved fingerprint on the newest release", () => {
  const s = initial(),
    id = "BOX-184"
  const assigned = reducer(s, { id, type: "assign", team: "checkout" })
  const resolved = reducer(assigned, { id, type: "resolve" })
  expect(resolved.records[id].status).toBe("resolved")
  const replay = reducer(resolved, { id, type: "simulate" })
  expect(replay.records[id]).toMatchObject({ status: "regressed", team: "checkout" })
  expect(replay.events).toHaveLength(s.events.length + 1)
  expect(replay.events[0].release).toBe("4.8.0")
  expect(replay.records["BOX-137"]).toBe(s.records["BOX-137"])
  expect(resolved.records[id].status).toBe("resolved")
})
it("counts ignored occurrences, supports restore and repairs a missing map per release", () => {
  const s = initial(),
    id = "BOX-184"
  const muted = reducer(s, { id, type: "ignore" })
  const silent = reducer(muted, { id, type: "simulate" })
  expect(silent.records[id].status).toBe("ignored")
  expect(silent.records[id].history[0].action).toBe("muted")
  expect(reducer(silent, { id, type: "restore" }).records[id].status).toBe("open")
  const fixed = reducer(s, { type: "repair", release: "4.7.1" })
  expect(fixed.maps["4.7.1"]).toBe(true)
  expect(s.maps["4.7.1"]).toBe(false)
  expect(scoped(s.events, "1h", "4.7.1", now)).toHaveLength(0)
})
