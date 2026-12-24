import { it, expect } from "vitest"
import {
  dateKey,
  day,
  rate,
  lost,
  formatRate,
  delta,
  validate,
  compare,
  createView,
  defaults,
} from "./insights"
import { initial } from "./engine"
it("preserves calendar days and independent saved cohorts when changing dates", () => {
  expect(dateKey(day("2026-04-01"))).toBe("2026-04-01")
  const a = createView(defaults, 1, "  Editors  ")
  expect(a.name).toBe("Editors")
  expect(a.query).not.toBe(defaults.query)
  const b = { ...defaults, query: { ...initial, from: "2026-04-01", device: "mobile" as const } }
  expect(compare(b, null)?.from).toBe("2026-01-30")
  expect(compare(b, a)).toEqual(initial)
  expect(compare({ ...b, mode: "off" }, null)).toBeNull()
})
it("computes ordered losses, overall and relative rates including missing denominators", () => {
  expect(lost([["A", "B", "C"], ["C", "B"], ["C"], []], 1)).toEqual(["A"])
  expect(lost([["A"]], 0)).toEqual([])
  expect(rate([20, 10, 2, 0], 2, false)).toBe(10)
  expect(rate([20, 10, 2, 0], 2, true)).toBe(20)
  expect(rate([1, 0, 0, 0], 2, true)).toBeNull()
  expect(formatRate(null)).toBe("—")
  expect(formatRate(0)).toBe("0%")
  expect(delta(3.75, 8.15)).toBe("−4.4")
  expect(delta(0, 0)).toBe("0")
})
it("rejects empty, ambiguous and overlong names", () => {
  expect(validate("  ", [])).toBe("required")
  expect(validate("a".repeat(61), [])).toBe("long")
  expect(validate(" TEST  ", ["test"])).toBe("duplicate")
  expect(validate("五月", [])).toBeNull()
})
