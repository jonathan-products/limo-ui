import { it, expect } from "vitest"
import { start, reduce, scope, resolve, address, summary, translate, channelOf } from "./model"
import { seed, channels } from "./fixtures"
import { words } from "./words"
it("keeps selection, drafts, unread and failures scoped even with a newer draft", () => {
  const s = start()
  const a = reduce(s, { type: "draft", key: "night-train", value: "newer" })
  const b = reduce(a, { type: "send", key: "proof", body: "  A  ", offline: true })
  expect(b.failed.proof).toBe("A")
  expect(a.failed.proof).toBeUndefined()
  const c = reduce(b, { type: "draft", key: "proof", value: "later" })
  const d = reduce(c, { type: "retry", key: "proof" })
  expect(d.drafts).toEqual({ "night-train": "newer", proof: "later" })
  expect(d.messages.at(-1)).toMatchObject({ parent: "proof", channel: "night-train", body: "A", author: 4 })
  expect(reduce(d, { type: "retry", key: "proof" })).toBe(d)
  expect(reduce(b, { type: "send", key: "proof", body: "lost", offline: false })).toBe(b)
  expect(reduce(b, { type: "discard", key: "proof" }).failed.proof).toBeFalsy()
  expect(reduce(s, { type: "send", key: "what", body: "body", offline: false })).toBe(s)
  expect(reduce(s, { type: "send", key: "proof", body: "  ", offline: false })).toBe(s)
  expect(channelOf(s.messages, "unknown")).toBeUndefined()
})
it("toggles each reaction and bookmark independently and resets the unread boundary", () => {
  const s = start()
  const react = { type: "react" as const, id: "proof", icon: "👍" }
  const a = reduce(s, react)
  expect(a.mine.proof).toContain("👍")
  expect(reduce(a, react).mine.proof).toEqual([])
  const b = reduce(a, { type: "save", id: "proof" })
  expect(b.saved).toContain("proof")
  expect(reduce(b, { type: "save", id: "proof" }).saved).toEqual(s.saved)
  expect(reduce(s, { type: "read", channel: "night-train", first: "" }).first["night-train"]).toBe("")
})
it("resolves a reply, preserving locale and the exact Cases route without leaking a query", () => {
  const url = address("https://example.test/path?lang=zh-CN&unrelated=ignore#/cases/slack", "red")
  expect(url).toBe("https://example.test/path?lang=zh-CN&slackMessage=red#/cases/slack")
  expect(resolve("red")).toMatchObject({ id: "red", parent: "proof", channel: "night-train" })
  expect(resolve("__proto__")).toBeUndefined()
  expect(address("https://example.test/", "proof")).toBe(
    "https://example.test/?slackMessage=proof#/cases/slack",
  )
})
it("extracts only actual source lines and tasks, preserving edited text across summary updates", () => {
  const s = start()
  const a = summary(scope(s.messages, "proof"))
  expect(a.some((row) => row.task)).toBe(true)
  expect(a.every((row) => row.id === "proof" || resolve(row.id)?.parent === "proof")).toBe(true)
  const b = reduce(s, { type: "send", key: "proof", body: "[] Book the courier", offline: false })
  const notes = summary(
    scope(b.messages, "night-train"),
    a.map((row) => ({ ...row, text: "Edited", done: true })),
  )
  expect(notes.find((row) => row.id === "proof")).toMatchObject({ text: "Edited", done: true })
  expect(notes.at(-1)).toMatchObject({ task: true })
  expect(translate(notes.at(-1)!.body, "zh-CN")).toBe("Book the courier")
  expect(scope(s.messages, "print-check")).toEqual([])
  expect(scope(b.messages, "art-desk").some((m) => m.parent === "proof")).toBe(false)
})
it("keeps all local translations aligned and fixture ids unambiguous", () => {
  expect(Object.keys(words.en).sort()).toEqual(Object.keys(words["zh-CN"]).sort())
  expect(new Set(seed.map((m) => m.id)).size).toBe(seed.length)
  for (const m of seed) {
    expect(channels.some((c) => c.id === m.channel)).toBe(true)
    expect(translate(m.body, "zh-CN")).not.toBe(translate(m.body, "en"))
    if (m.parent) expect(resolve(m.parent)?.channel).toBe(m.channel)
  }
})
