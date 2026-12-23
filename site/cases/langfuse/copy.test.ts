import { expect, it } from "vitest"
import { copy } from "./copy"
it("uses the same vocabulary across languages", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  for (const part of ["filters", "flame", "timeline", "code"] as const)
    expect(Object.keys(copy.en[part]).sort()).toEqual(Object.keys(copy["zh-CN"][part]).sort())
})
it("describes empty, filtered, singular, nested and hidden results in either language", () => {
  for (const t of Object.values(copy)) {
    expect(
      new Set(
        [
          [0, 0],
          [2, 0],
          [2, 1],
          [1, 1],
          [2, 2],
        ].map(([n, k]) => t.timeline.count(n, k)),
      ).size,
    ).toBe(5)
    expect(t.timeline.timing("2 s", "500 ms")).toContain("500 ms")
    expect(t.timeline.timing("2 s", "500 ms", "parent")).toContain("parent")
    for (const label of [
      t.filters.rule,
      t.filters.field,
      t.filters.operator,
      t.filters.value,
      t.filters.remove,
    ])
      expect(label(4)).toContain("4")
    expect(t.hidden(t.Poor, "tr_71bf")).toContain("tr_71bf")
  }
})
