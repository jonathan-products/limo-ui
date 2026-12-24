import { expect, it } from "vitest"
import { boot, decide, finish, manual, plan, type Session } from "./session"
import { reference, target, initial, checks } from "./model"

function review(s = boot()) {
  return finish(s, plan(s, "weekend", target(s.docs))!)
}
it("snapshots a single selection, applies independent edits and reverses a decision", () => {
  const a = review()
  expect(a.review?.patches).toHaveLength(2)
  const b = decide(decide(a, "weekend", "accepted"), "rename", "rejected")
  expect(b.docs.estimate).not.toBe(initial.estimate)
  expect(b.docs.tests).toBe(initial.tests)
  expect(b.docs.calendar).toBe(initial.calendar)
  expect(decide(b, "weekend", "pending").docs).toEqual(initial)
  expect(a.history[0].refs[0].source).toBe(initial.estimate)
  expect(boot().docs).toEqual(initial)
})
it("never overwrites a manual edit, including during generation", () => {
  const a = boot()
  const user = manual(a, "estimate", "// unsaved")
  const b = finish(user, plan(a, "weekend", target(a.docs))!)
  expect(b.notice).toBe("stale")
  expect(b.docs).toEqual(user.docs)
  const c = manual(review(), "estimate", "draft")
  expect(decide(c, "weekend", "accepted")).toBe(c)
})
it("limits edits to the exact selection and requires both files when asking why", () => {
  const a = boot()
  const empty = { ...a, refs: [] }
  expect(finish(empty, plan(empty, "ask")!).notice).toBe("missing")
  const refs = [target(initial), reference(initial, "calendar")]
  const ready = { ...a, refs }
  const asked = finish(ready, plan(ready, "ask")!)
  expect(asked.docs).toBe(initial)
  expect(asked.notice).toBe(null)
  expect(finish(a, plan(a, "weekend", reference(initial, "estimate", 0, 4))!).notice).toBe("scope")
})
it("reproduces a failing boundary and repairs only calendar.ts", () => {
  let s: Session = decide(review(), "weekend", "accepted")
  s = decide(finish(s, plan(s, "tests")!), "tests", "accepted")
  expect(
    checks(s.docs)
      .filter((x) => x.actual !== x.expected)
      .map((x) => x.id),
  ).toEqual(["month"])
  const fixed = decide(finish(s, plan(s, "month")!), "month", "accepted")
  expect(fixed.docs.estimate).toBe(s.docs.estimate)
  expect(checks(fixed.docs).every((x) => x.expected === x.actual)).toBe(true)
})

it("recognizes both languages and refuses unrecognized prompts", async () => {
  const { interpret, attach, pending, limit } = await import("./session")
  expect(["add tests", "补充测试", "跨月", "跳过周末", "unrelated"].map(interpret)).toEqual([
    "tests",
    "tests",
    "month",
    "weekend",
    null,
  ])
  const a = boot()
  expect(attach(a.refs, target(initial))).toHaveLength(2)
  expect(pending(a)).toBe(0)
  const over = { ...a, refs: [{ ...a.refs[0], text: "a".repeat(limit + 1) }] }
  expect(finish(over, plan(over, "ask")).notice).toBe("over")
  expect(manual(a, "estimate", initial.estimate)).toBe(a)
  expect(finish(a, plan(a, "ask")).history.at(-1)?.answer).toBe("why")
  const changed = manual(a, "calendar", "invalid")
  const valid = { ...changed, refs: [target(initial), reference(changed.docs, "calendar")] }
  expect(finish(valid, plan(valid, "ask")).history.at(-1)?.answer).toBe("unrecognized")
})
it("tracks the evidence behind each reply without rewriting older snapshots", () => {
  function ask(s: Session) {
    const ready = { ...s, refs: [target(s.docs), reference(s.docs, "calendar")] }
    return finish(ready, plan(ready, "ask")).history.at(-1)?.answer
  }
  const a = decide(review(), "weekend", "accepted")
  expect(ask(a)).toBe("fixed")
  const b = decide(finish(a, plan(a, "tests")), "tests", "accepted")
  expect(ask(b)).toBe("boundary")
  const c = decide(finish(b, plan(b, "month")), "month", "accepted")
  expect(ask(c)).toBe("verified")
  expect(finish(c, plan(c, "tests")).notice).toBe("scope")
})
it("requires actual code for an explanation and does not confuse @tests with a test instruction", async () => {
  const { interpret } = await import("./session")
  expect(interpret("@tests skip weekends")).toBe("weekend")
  const s = boot()
  const tiny = {
    ...s,
    refs: [
      reference(
        initial,
        "estimate",
        initial.estimate.indexOf("estimate"),
        initial.estimate.indexOf("estimate") + 8,
      ),
      reference(initial, "calendar", 0, 1),
    ],
  }
  expect(finish(tiny, plan(tiny, "ask")).notice).toBe("missing")
})
it("rejects ambiguous anchors and stale secondary references without broadening edits", async () => {
  const { relocate } = await import("./session")
  const s = boot()
  const loop = checks(initial)[0].ref
  expect(relocate({ ...initial, estimate: initial.estimate + loop.text }, loop)).toBeNull()
  expect(relocate({ ...initial, estimate: "// changed" }, loop)).toBeNull()
  expect(relocate({ ...initial, estimate: "// changed" }, target(initial))).toBeNull()
  const edited = manual(s, "calendar", "// changed")
  const request = plan(edited, "weekend", target(initial), "skip weekends", "chat")
  expect(request.refs).toEqual(s.refs)
  expect(finish(edited, request).notice).toBe("stale")
})
