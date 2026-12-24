import { expect, it } from "vitest"
import { copy } from "./copy"
import { payload, initial, begin, advance, stop, result, check, save, sample, type State } from "./engine"
function finish(s: State) {
  return Array.from({ length: 8 }).reduce<State>((state) => advance(state, state.history[0].id), s)
}
it("reproduces item seven without changing historical inputs or writing partial results", () => {
  const failed = initial.history[0]
  expect(failed?.id).toBe("EX-1042")
  expect(failed.items).toHaveLength(12)
  expect(failed.items[6].address.postalCode).toBeUndefined()
  expect(failed.items[6].shipping.zip).toBe("94107")
  expect(result(failed, "validate").error).toBe(6)
  expect(result(failed, "route").status).toBe("skipped")
  const tested = check(failed.items, "shipping.zip")
  expect(tested.valid).toBe(12)
  expect(check(failed.items, "shipping.region").valid).toBe(0)
  expect(check([], "shipping.zip").valid).toBe(0)
  expect(save(initial, [], "shipping.zip")).toBe(initial)
  expect(save(initial, failed.items, "address.postalCode")).toBe(initial)
  expect(initial.ledger).not.toContain(failed.items[0].id)
})
it("retries immutable versions and commits each business key only once", () => {
  const source = initial.history[0]
  expect(source?.version).toBe(3)
  const v4 = save(initial, source.items, "shipping.zip")
  expect(v4.version).toBe(4)
  expect(save(v4, source.items, "shipping.zip")).toBe(v4)
  const broken = finish(begin(v4, { source, original: true }))
  expect(broken.history[0]).toMatchObject({ status: "failed", version: 3, parent: source.id })
  expect(broken.ledger).toEqual(initial.ledger)
  const fixed = finish(begin(broken, { source, original: false }))
  const run = fixed.history[0]
  expect(run).toMatchObject({ status: "success", version: 4, parent: source.id })
  expect(run.items).toEqual(source.items)
  expect(result(run, "standard").rows).toHaveLength(9)
  expect(result(run, "priority").rows).toHaveLength(3)
  expect(run.inserted).toHaveLength(12)
  expect(initial.history[0].status).toBe("failed")
  const again = finish(begin(fixed, { source, original: false }))
  expect(again.history[0].inserted).toHaveLength(0)
  expect(again.ledger).toEqual(fixed.ledger)
  expect(again.history[0].id).not.toBe(run.id)
})
it("guards stale ticks and separates a zero-item branch from a stopped or empty execution", () => {
  expect(initial.history.length).toBeGreaterThan(3)
  const running = begin(initial, { sample: "standard" })
  const id = running.history[0].id
  expect(begin(running, { sample: "empty" })).toBe(running)
  const stopped = stop(advance(running, id))
  expect(stopped.history[0].status).toBe("stopped")
  expect(advance(stopped, id)).toBe(stopped)
  expect(stop(stopped)).toBe(stopped)
  const next = begin(stopped, { sample: "standard" })
  expect(advance(next, id)).toBe(next)
  const complete = finish(next)
  expect(result(complete.history[0], "priority")).toMatchObject({ status: "success", rows: [] })
  expect(complete.history[0].inserted.length).toBe(sample("standard").length)
  const empty = finish(begin(complete, { sample: "empty" }))
  expect(empty.history[0].status).toBe("empty")
  expect(result(empty.history[0], "normalize").status).toBe("skipped")
  expect(empty.ledger).toEqual(complete.ledger)
})

it("localizes the same complete set of messages", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  expect(Object.values(copy["zh-CN"]).every(Boolean)).toBe(true)
  expect(Object.keys(copy["zh-CN"].delivery)).toEqual(Object.keys(copy.en.delivery))
  expect(Object.keys(copy["zh-CN"].narrow)).toEqual(Object.keys(copy.en.narrow))
  expect(copy["zh-CN"].item(7, 12)).toContain("7")
  expect(copy.en.count(1)).toBe("1 item")
})
it("records output for each stage without fabricating released data", () => {
  const complete = initial.history[1]
  const item = complete.items[0]
  expect(payload(complete, "normalize", item, "input")).toEqual(item)
  expect(payload(complete, "normalize", item, "output")).toMatchObject({ postalCode: "97204" })
  expect(payload(complete, "validate", item, "output")).toMatchObject({ valid: true })
  expect(payload(complete, "standard", item, "input")).toMatchObject({ queue: "fulfillment" })
  expect(payload(complete, "priority", complete.items[1], "input")).toMatchObject({ queue: "dispatch" })
  const replay = finish(begin(initial, { source: complete, original: true })).history[0]
  expect(payload(replay, "standard", item, "output")).toMatchObject({ write: "duplicate" })
  expect(payload(initial.history[0], "validate", initial.history[0].items[6], "output")).toBeNull()
})
it("marks a staged queue receipt as discarded when stopped before the second branch", () => {
  const start = begin(initial, { sample: "standard" })
  const pending = Array.from({ length: 5 }).reduce<State>((s) => advance(s, s.history[0].id), start)
  const source = pending.history[0]
  expect(payload(source, "standard", source.items[0], "output")).toMatchObject({ write: "pending" })
  const canceled = stop(pending)
  expect(payload(canceled.history[0], "standard", source.items[0], "output")).toMatchObject({
    write: "discarded",
  })
  expect(canceled.ledger).toEqual(initial.ledger)
})
