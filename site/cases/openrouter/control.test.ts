import { expect, it } from "vitest"
import { initial, ordered, run, sum } from "./engine"
import {
  flip,
  move,
  parseLimit,
  parseTokens,
  reducer,
  startState,
  view,
  matching,
  profile,
} from "./control"
it("parses whole tokens and decimal dollars without rounding or exponent coercion", () => {
  expect(parseLimit("0.000000007")).toBe(7)
  expect(parseLimit("100")).toBe(100_000_000_000)
  expect(parseLimit("0")).toBe(0)
  for (const s of ["1e2", "-1", ".", "0.0000000001", "", "1,4", "1234"]) expect(parseLimit(s)).toBeNull()
  expect(parseTokens("1000000")).toBe(1e6)
  for (const s of ["", "000", "-1", "Infinity", "900000000", "9.1"]) expect(parseTokens(s)).toBeNull()
})
it("preserves priorities when browsing and switches to manual on explicit reorder", () => {
  const a = { ...initial, sort: "cost" as const }
  expect(ordered(move(a, "slate", -1))).toEqual(["slate", "swift", "prism"])
  expect(move(a, "swift", -1)).toBe(a)
  expect(move(a, "slate", -1).sort).toBe("custom")
  expect(flip(flip(initial.queue, "orbit"), "orbit")).toEqual(initial.queue)
  expect(matching({ ...initial, required: ["vision", "reason"] }, "", "estimate")).toEqual([])
  expect(matching(initial, "SLATE", "latency").map((x) => x.id)).toEqual(["slate"])
  expect(matching(initial, "", "estimate")[0].id).toBe("swift")
  expect(profile(initial, "receipts").required).toEqual(["json", "vision"])
})
it("appends one frozen bill and keeps the previous run when retrying", () => {
  const a = startState()
  const original = sum(a.records)
  const b = reducer(a, { type: "begin", config: initial })
  expect(reducer(b, { type: "begin", config: initial })).toBe(b)
  expect(view(b)?.attempts).toHaveLength(0)
  const c = reducer(b, { type: "tick", id: b.active!.id })
  expect(view(c)?.attempts[0].outcome).toBe("rate")
  const d = reducer(c, { type: "stop" })
  expect(d.records.at(-1)?.status).toBe("stopped")
  expect(sum(d.records)).toBe(original)
  const e = reducer(d, { type: "begin", config: { ...initial, fault: "none" } })
  expect(reducer(e, { type: "tick", id: b.active!.id })).toBe(e)
  const f = reducer(e, { type: "tick", id: e.active!.id })
  expect(f.records).toHaveLength(a.records.length + 2)
  expect(f.records.at(-1)).toEqual(run(e.active!.id, { ...initial, fault: "none" }, original))
  expect(f.active).toBeNull()
})
