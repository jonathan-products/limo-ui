import { it, expect } from "vitest"
import { create, change, revision, fork, rank, allTools, type Session } from "./session"
const initial = () => create()[0]
const run = (s: Session) => change(change(s, { type: "draft", value: "Rank by SKU" }), { type: "send" })
const tick = (s: Session) => change(s, { type: "tick" })
it("forks only through the selected answer, without sharing files or drafts", () => {
  const parent = initial()
  const child = fork(parent, 1, "9")
  expect(child.turns).toHaveLength(1)
  expect(revision(child)).toBe("base")
  expect(revision(parent)).toBe("Atlas")
  expect(child.parent).toBe(parent.id)
})
it("asks before each edit and ignores duplicate decisions", () => {
  const ask = tick(tick(run(fork(initial(), 1, "9"))))
  expect(ask.active?.phase).toBe("ask")
  const reject = change(ask, { type: "reject" })
  expect(revision(reject)).toBe("base")
  expect(reject.turns.at(-1)?.phase).toBe("denied")
  expect(change(reject, { type: "approve" })).toBe(reject)
  const edited = change(ask, { type: "approve" })
  expect(revision(edited)).toBe("Atlas")
  expect(tick(tick(run(tick(edited)))).active?.phase).toBe("ask")
})
it("checks actual fixture order, pauses and retries a failed test without replaying edits", () => {
  const start = change(fork(initial(), 1, "7"), { type: "model", value: "Swift" })
  const testing = change(tick(tick(run(start))), { type: "approve" })
  const paused = change(testing, { type: "pause" })
  expect(tick(paused)).toBe(paused)
  expect(revision(paused)).toBe("Swift")
  const failed = tick(change(paused, { type: "resume" }))
  expect(failed.turns.at(-1)?.phase).toBe("failed")
  expect(rank("Swift")).not.toEqual(rank("Atlas"))
  expect(change(failed, { type: "fix" }).active?.model).toBe("Atlas")
})
it("restores prompts, redo snapshots and clears redo on a fresh run", () => {
  const undo = change(initial(), { type: "undo" })
  expect(revision(undo)).toBe("base")
  expect(undo.draft).toBeTruthy()
  expect(revision(change(undo, { type: "redo" }))).toBe("Atlas")
  expect(run(undo).future).toEqual([])
})
it("can unblock every tool, stop a blocked run and plan without editing", () => {
  for (const tool of allTools) {
    const s = run({ ...fork(initial(), 1, "7"), tools: allTools.filter((x) => x !== tool) })
    const waiting = tool === "test" ? change(tick(tick(s)), { type: "approve" }) : tick(tick(s))
    expect(waiting.active?.blocked).toBe(tool)
    expect(change(waiting, { type: "enable" }).active?.blocked).toBeUndefined()
    expect(change(waiting, { type: "cancel" }).active).toBeUndefined()
  }
  const plan = tick(tick(run({ ...initial(), mode: "plan" })))
  expect(plan.turns.at(-1)?.phase).toBe("planned")
  expect(revision(plan)).toBe("Atlas")
})
