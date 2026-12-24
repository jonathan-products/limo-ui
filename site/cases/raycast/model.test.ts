import { expect, it } from "vitest"
import { copy } from "./copy"
import { initial, results, reduce, extract, tidy, ids } from "./model"
it("keeps translated labels in sync and resolves searches across languages", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  const rows = results(initial, "")
  expect(new Set(rows.map((r) => r.id)).size).toBe(ids.length)
  expect(rows.slice(0, 4).map((r) => r.group)).toEqual(["favorites", "favorites", "recent", "recent"])
  expect(results(initial, "  摘取   tasks ").map((r) => r.id)).toEqual(["extract"])
  expect(results(initial, "xxq")).toEqual([])
})
it("extracts actionable lines only, normalizing whitespace and ignoring existing tasks", () => {
  const note =
    "todo:  Run   lights \nTODO: run lights\n待办： 闭馆 \n- [ ] Book taxi\n- [x] Go\nTODO:  \nMeet at 9"
  expect(extract(note, [{ text: "book taxi", done: true }])).toEqual(["Run lights", "闭馆"])
  expect(tidy("  a    b\n  \n a b \n  c ")).toBe("a b\nc")
})
it("guards shortcut collisions, scopes undo to workspace writes and keeps pins separate", () => {
  const start = reduce(initial, { type: "bind", id: "board", slot: 1 })
  expect(start).toBe(initial)
  const bound = reduce(start, { type: "bind", id: "board", slot: 3 })
  expect(bound.keys.board).toBe(3)
  expect(reduce(bound, { type: "bind", id: "board", slot: 0 }).keys.board).toBeUndefined()
  const edited = reduce(bound, { type: "write", data: { ...initial.data, note: "New" } })
  const pinned = reduce(edited, { type: "pin", id: "note" })
  const undone = reduce(pinned, { type: "undo" })
  expect(undone.data).toEqual(initial.data)
  expect(undone.pins).toContain("note")
  expect(reduce(undone, { type: "undo" })).toBe(undone)
  expect(reduce(undone, { type: "pin", id: "note" }).pins).not.toContain("note")
})
it("deduplicates recents and preserves history when an item is pinned", () => {
  const seen = reduce(initial, { type: "visit", id: "extract" })
  const again = reduce(seen, { type: "visit", id: "extract" })
  expect(again.recent).toEqual(seen.recent)
  expect(results(again, "").filter((row) => row.id === "extract")).toHaveLength(1)
  expect(reduce(again, { type: "forget", id: "extract" }).recent).not.toContain("extract")
})
