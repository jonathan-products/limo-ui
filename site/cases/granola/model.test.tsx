import { it, expect } from "vitest"
import { initial, update, summary, meetings, quote, stale } from "./model"
import { words } from "./words"
const w = words.en
it("binds citations to visible timestamps and rejects invalid edits", () => {
  const base = initial("pier")
  expect(Object.keys(w).sort()).toEqual(Object.keys(words["zh-CN"]).sort())
  expect(summary(base, w).map((l) => l.index)).toEqual([0, 1, 2, 3, 4])
  for (const [index, text] of [
    [1, "  "],
    [7, "future"],
    [1, "a".repeat(501)],
  ] as const)
    expect(update(base, { type: "correct", index, text })).toBe(base)
  const changed = update(base, { type: "correct", index: 1, text: "  Friday  " })
  expect(stale(changed)).toBe(true)
  expect(quote(changed, 1, words["zh-CN"])).toBe("Friday")
  expect(summary(changed, w)[1].outdated).toBe(true)
  const generated = update(changed, { type: "generate" })
  expect(summary(generated, w)[1]).toMatchObject({ text: "Friday", outdated: false })
  expect(stale(generated)).toBe(false)
  expect(quote(update(generated, { type: "undo", index: 1 }), 1, w)).toBe(quote(base, 1, w))
})
it("recovers once, never advances past the end and handles no speech", () => {
  const base = initial("night")
  expect(update(base, { type: "generate" })).toBe(base)
  expect(summary(base, w)).toEqual([])
  const live = update(base, { type: "play" })
  const off = update(live, { type: "disconnect" })
  for (const type of ["next", "play", "tick"] as const) expect(update(off, { type })).toBe(off)
  expect(update(base, { type: "tick" })).toBe(base)
  const resumed = update(off, { type: "recover" })
  expect(resumed.mode).toBe("playing")
  const end = Array.from({ length: 20 }).reduce<typeof resumed>((s) => update(s, { type: "tick" }), resumed)
  expect(end.count).toBe(meetings.night.length)
  expect(end.mode).toBe("ended")
  expect(update(end, { type: "next" })).toBe(end)
  expect(update(end, { type: "play" })).toBe(end)
  expect(update(update(live, { type: "pause" }), { type: "next" }).count).toBe(1)
})
it("keeps hand edits and owners through corrections and more segments", () => {
  const s = initial("pier")
  const edit = update(s, { type: "task", index: 3, text: "Print map", owner: 2 })
  expect(update(s, { type: "task", index: 0, text: "Not a task", owner: 0 })).toBe(s)
  expect(update(s, { type: "task", index: 3, text: " ", owner: 2 })).toBe(s)
  expect(update(s, { type: "task", index: 3, text: "Bad", owner: 7 })).toBe(s)
  const done = update(edit, { type: "toggle", index: 3 })
  const more = update(update(done, { type: "next" }), { type: "generate" })
  expect(summary(more, w)[3]).toMatchObject({ text: "Print map", owner: 2, done: true })
  expect(summary(update(more, { type: "reset", index: 3 }), w)[3].text).not.toBe("Print map")
  expect(update(more, { type: "toggle", index: 10 })).toBe(more)
})
