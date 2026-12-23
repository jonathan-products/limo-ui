import { it, expect } from "vitest"
import { books, advance, move, rewrite } from "./model"
it("moves related evidence together and respects page boundaries", () => {
  const page = books.harbor.present
  const moved = move(page, "route", 1)
  expect(moved[3]).toBe(page[2])
  expect(moved[3].comments.length).toBe(2)
  expect(move(page, page[0].id, -1)).toBe(page)
  expect(move(page, "missing", 1)).toBe(page)
})
it("joins typing, forks after undo, restores saved snapshots and limits history", () => {
  const start = books.harbor
  const edit = advance(start, start.present.slice(1), "route")
  const next = advance(edit, edit.present.slice(1), "route")
  expect(advance(next, "undo").present).toBe(start.present)
  const saved = advance(next, "save")
  const draft = advance(saved, edit.present)
  const restored = advance(draft, "restore")
  expect(restored.present).toBe(saved.present)
  expect(advance(restored, "undo").present).toBe(edit.present)
  expect(advance(advance(restored, "undo"), "redo").present).toBe(saved.present)
  expect(advance(advance(draft, "undo"), start.present).future).toEqual([])
  expect(advance(start, "redo")).toBe(start)
  expect(advance(start, "undo")).toBe(start)
  expect(advance(start, "restore")).toBe(start)
  const many = Array.from({ length: 101 }).reduce<typeof start>(
    (book) => advance(book, [...book.present]),
    start,
  )
  expect(many.past.length).toBe(80)
})
it("edits the actual local draft and handles blank and long input", () => {
  expect(rewrite(" We need to record at dusk. ")).toBe("Record at dusk.")
  expect(rewrite("我们需要录下潮声。")).toBe("录下潮声。")
  expect(rewrite("   ")).toBe("")
  expect(rewrite("a".repeat(601))).toBe("")
})
it("turns the exhibition draft into a concrete route instruction in either language", () => {
  expect(
    rewrite(
      "We need to start at the ferry steps at dusk. Let the first horn fade before the narrator introduces the harbor.",
    ),
  ).toBe("Start at the ferry steps at dusk. Introduce the harbor only after the first horn fades.")
  expect(rewrite("我们需要在黄昏时从渡口石阶出发。等第一声汽笛淡去，再由旁白介绍港湾。")).toBe(
    "黄昏时从渡口石阶出发。第一声汽笛淡去后，再用旁白介绍港湾。",
  )
})
