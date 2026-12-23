import { it, expect } from "vitest"
import {
  initial,
  parse,
  build,
  apply,
  undo,
  redo,
  pick,
  replace,
  reorder,
  value,
  runs,
  rewrite,
  plain,
  outline,
  changeList,
  valid,
  styles,
} from "./deck"
import { words } from "./words"
it("parses headings with their own content and rejects incomplete or excessive outlines", () => {
  const source = "# Blue\r\nA.\nB.\n\n# Dawn\nC."
  const data = parse(source)
  expect(data).toEqual([
    { title: "Blue", body: "A. B." },
    { title: "Dawn", body: "C." },
  ])
  expect(parse("")).toBe("empty")
  expect(parse("No title")).toBe("format")
  expect(parse("# Title\n# Next\nHello")).toBe("format")
  expect(parse("# Title\n" + "x".repeat(211))).toBe("length")
  expect(parse("# Title\nBody\n".repeat(13))).toBe("limit")
  if (typeof data === "string") throw Error(data)
  const first = build(data, 2, "ember")
  expect(first).toEqual(build(data, 2, "ember"))
  expect(first.cards[0].id).not.toBe(initial.deck.cards[0].id)
  expect(outline(first, "en")).toContain("# Dawn\nC.")
  expect(outline(initial.deck, "zh-CN")).toContain("星")
})
it("preserves identity and formatting when moving a card and branching after undo", () => {
  const d = initial.deck
  const a = apply(initial, replace(d, { body: [{ text: "mine", marks: ["bold"] }] }), "edit")
  const order = a.deck.cards.map((c) => c.id).reverse()
  const b = apply(a, reorder(a.deck, order), "move")
  expect(pick(b.deck).body).toEqual([{ text: "mine", marks: ["bold"] }])
  expect(reorder(d, [])).toBe(d)
  expect(
    reorder(
      d,
      order.map(() => order[0]),
    ),
  ).toBe(d)
  expect(redo(undo(b)).deck).toEqual(b.deck)
  expect(undo(initial)).toBe(initial)
  expect(redo(initial)).toBe(initial)
  const c = apply(undo(b), { ...a.deck, palette: "tide" }, "theme")
  expect(c.next).toHaveLength(0)
  expect(c.serial).toBeGreaterThan(b.serial)
  expect(changeList(c.deck, d, "en")).toEqual(expect.arrayContaining(["theme", "edit"]))
  expect(changeList(d, b.deck, "en")).toContain("move")
  expect(changeList(d, { ...d, cards: [] }, "en")).toContain("count")
  expect(changeList(d, replace(d, { layout: "full" }), "en")).toContain("layout")
})
it("derives rewrite proposals without mutating the original", () => {
  const c = pick(initial.deck)
  expect(value(c.title, "en")).toBe("After dark")
  for (const locale of ["zh-CN", "en"] as const)
    for (const mode of styles) {
      const original = plain(runs(c, locale))
      const next = rewrite(original, mode, locale)
      expect(next).not.toBe(original)
      expect(next.length).toBeLessThanOrEqual(210)
      expect(plain(runs(c, locale))).toBe(original)
    }
  expect(valid("", "Text")).toBe(false)
  expect(valid("x".repeat(70), "Text")).toBe(false)
  expect(Object.keys(words.en).sort()).toEqual(Object.keys(words["zh-CN"]).sort())
})
it("guards bounds and limits suggestions to editable content", () => {
  expect(() => build([], 0, "tide")).toThrow(RangeError)
  expect(apply(initial, initial.deck, "edit")).toBe(initial)
  expect(rewrite("X".repeat(70), "concise", "en")).toHaveLength(43)
  expect(rewrite("Y".repeat(210), "invite", "en").length).toBeLessThanOrEqual(210)
  expect(rewrite("Hi!", "concise", "en")).toBe("Hi!")
})
it("keeps localized example values across generation without translating user text", () => {
  const parsed = parse(outline(initial.deck, "en"))
  if (typeof parsed === "string") throw Error(parsed)
  const generated = build([...parsed, { title: "My card", body: "Sample 4.8" }], 1, "dusk")
  expect(outline(generated, "zh-CN")).toContain("星空入夜")
  expect(outline(generated, "zh-CN")).toContain("My card")
  expect(rewrite("Price 4.8 per item. Next.", "concise", "en")).toBe("Price 4.8 per item.")
  expect(valid("Notes", "A\n".repeat(20))).toBe(false)
  expect(rewrite("x".repeat(41) + "🪐" + "x".repeat(8), "concise", "en")).not.toMatch(/[\uD800-\uDBFF]…/)
})
