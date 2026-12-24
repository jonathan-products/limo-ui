import { describe, expect, it } from "vitest"
import { initial, apply, stamp, slots, dayIn, clock, block, host, zones } from "./model"
const db = initial()
const fresh = { kind: "hold", at: stamp(10, 14), minutes: 30, guest: "Mira Sun" } as const
const run = (...steps: Parameters<typeof apply>[1][]) => steps.reduce(apply, db)
describe("March desk", () => {
  it("follows daylight saving and local midnight without browser-zone dates", () => {
    expect(clock(stamp(12, 14), zones[0])).toBe("09:00")
    expect(clock(stamp(15, 14), zones[0])).toBe("10:00")
    expect(dayIn(stamp(10, 16), "Asia/Shanghai")).toBe(11)
    expect(slots(11, "Asia/Shanghai", 30)).toContain(stamp(10, 16))
    expect(slots(10, "Asia/Shanghai", 30)).not.toContain(stamp(10, 16))
    expect(slots(14, host, 30)).toEqual([])
  })
  it("checks full half-open intervals including the wrap-up", () => {
    expect(block(db, stamp(10, 10), 30)).toBeUndefined()
    expect(block(db, stamp(10, 10), 60)).toBe("buffer")
    expect(block(db, stamp(10, 10, 30), 60)).toBe("busy")
    expect(block(db, stamp(10, 11), 30)).toBe("busy")
    expect(block(db, stamp(10, 11, 30), 30)).toBe("buffer")
    expect(block(db, stamp(10, 15), 30)).toBe("studio")
    expect(block(db, stamp(10, 15, 30), 30)).toBeUndefined()
  })
  it("rejects invalid input and duplicate holds", () => {
    for (const change of [
      { at: stamp(14, 14) },
      { at: stamp(10, 11, 30), minutes: 60 as const },
      { at: NaN },
      { guest: "" },
    ])
      expect(apply(db, { ...fresh, ...change })).toBe(db)
    const next = run(fresh)
    expect(apply(next, fresh)).toBe(next)
    expect(next.rows[0].status).toBe("held")
    expect(block(next, fresh.at, 30)).toBe("held")
    expect(initial()).toEqual(db)
  })
  it("expires only pending holds, refuses stale confirmation, can recover", () => {
    const expired = run(fresh, { kind: "tick" })
    expect(expired.rows[0].status).toBe("expired")
    expect(apply(expired, { kind: "confirm", id: 3 })).toBe(expired)
    expect(apply(expired, { kind: "restore", id: 3 }).rows[0].status).toBe("confirmed")
    expect(apply(db, { kind: "tick" })).toBe(db)
  })
  it("preserves original on conflict, releases it on successful reschedule", () => {
    const conflict = apply(db, { kind: "move", id: 1, at: stamp(10, 15) })
    expect(conflict).toBe(db)
    expect(apply(db, { kind: "move", id: 1, at: stamp(10, 11) })).toBe(db)
    const next = apply(db, { kind: "move", id: 1, at: stamp(10, 11, 30) })
    expect(block(next, stamp(10, 10), 60)).toBeUndefined()
    expect(next.rows[0].events[0]).toMatchObject({
      kind: "move",
      from: stamp(10, 11),
      at: stamp(10, 11, 30),
    })
  })
  it("rechecks restores and disallows repeated cancellation", () => {
    expect(apply(db, { kind: "restore", id: 2 })).toBe(db)
    const cancelled = run({ kind: "cancel", id: 1 })
    expect(apply(cancelled, { kind: "cancel", id: 1 })).toBe(cancelled)
    expect(apply(cancelled, { kind: "restore", id: 2 }).rows[1].status).toBe("confirmed")
    expect(apply(db, { kind: "cancel", id: -1 })).toBe(db)
    expect(
      run(
        fresh,
        { kind: "confirm", id: 3 },
        { kind: "cancel", id: 3 },
        { kind: "restore", id: 3 },
      ).rows[0].events.map((e) => e.kind),
    ).toEqual(["restore", "cancel", "confirm", "hold"])
  })
})
