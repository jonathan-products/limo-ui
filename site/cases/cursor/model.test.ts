import { expect, it } from "vitest"
import { apply, checks, files, initial, location, reference, suggest, target } from "./model"

it("binds UTF-16 selection offsets and inclusive line numbers to the original text", () => {
  const docs = { ...initial, estimate: "🚚\nA\nB\nC" }
  const ref = reference(docs, "estimate", 3, 7)
  expect(ref.text).toBe("A\nB\n")
  expect(ref.source).toBe(docs.estimate)
  expect(location(ref)).toBe("estimate.ts:2–3")
  expect(location(reference(docs, "estimate", 5, 6))).toBe("estimate.ts:3")
  expect(location(reference({ ...docs, tests: "" }, "tests"))).toBe("estimate.test.ts:1")
  expect(reference(docs, "estimate", -5, 100).text).toBe(docs.estimate)
  expect(reference(docs, "estimate", 7, 3).text).toBe("")
  expect(reference(docs, "calendar").text).toBe(docs.calendar)
})

it("restricts suggestions to complete spans in a current selection", () => {
  const ref = target(initial)
  expect(ref.text).toContain("export function estimate")
  expect(ref.text).not.toContain("import")
  const patches = suggest(initial, "weekend", ref)
  expect(patches.map((p) => p.title)).toEqual(["weekend", "rename"])
  const [fix] = patches
  const end = fix.start + fix.before.length
  expect(suggest(initial, "weekend", reference(initial, "estimate", fix.start, end))).toEqual([fix])
  expect(suggest(initial, "weekend", reference(initial, "estimate", fix.start + 1, end))).toEqual([])
  expect(suggest(initial, "weekend", reference(initial, "tests"))).toEqual([])
  expect(suggest(initial, "tests", ref)).toEqual([])
  expect(suggest(initial, "month", ref)).toEqual([])
  expect(suggest({ ...initial, estimate: initial.estimate + " " }, "weekend", ref)).toEqual([])
  const empty = { ...initial, estimate: "" }
  expect(target(empty).text).toBe("")
  expect(target({ ...initial, estimate: initial.estimate.slice(0, -1) }).text).toBe("")
  expect(suggest(empty, "weekend")).toEqual([])
})

it("keeps the optional rename independent in either order and rejects stale edits", () => {
  const [fix, rename] = suggest(initial, "weekend")
  const renamed = apply(initial, rename)
  expect(renamed.estimate).not.toBe(initial.estimate)
  expect(checks(renamed)).toMatchObject([{ actual: "2025-03-09" }])
  const fixed = apply(initial, fix)
  expect(apply(renamed, fix)).toEqual(apply(fixed, rename))
  expect(suggest(fixed, "weekend")).toEqual([])
  expect(suggest(renamed, "weekend")).toEqual([fix])
  expect(apply(fixed, fix)).toBe(fixed)
  const changed = { ...initial, estimate: initial.estimate.replace(fix.before, "return null") }
  expect(apply(changed, fix)).toBe(changed)
  expect(apply(initial, { ...fix, start: -1 })).toBe(initial)
  expect(initial.estimate).toContain(fix.before)
})

it("traces Friday to Sunday, handles weekends and reproduces the month rollover", () => {
  expect(files.estimate).toBe("src/estimate.ts")
  expect(checks(initial)).toMatchObject([
    { id: "friday", expected: "2025-03-11", actual: "2025-03-09", ref: { file: "estimate" } },
  ])
  const fixed = apply(initial, suggest(initial, "weekend")[0])
  expect(checks(fixed)).toMatchObject([{ id: "friday", actual: "2025-03-11" }])
  const expanded = apply(fixed, suggest(fixed, "tests")[0])
  expect(expanded.tests).toContain("2025-04-02")
  expect(suggest(expanded, "tests")).toEqual([])
  expect(checks(expanded)).toMatchObject([
    { id: "friday", expected: "2025-03-11", actual: "2025-03-11" },
    { id: "saturday", expected: "2025-03-11", actual: "2025-03-11" },
    { id: "month", expected: "2025-04-02", actual: "2025-03-02", ref: { file: "calendar" } },
  ])
  const repaired = apply(expanded, suggest(expanded, "month")[0])
  expect(checks(repaired).every((check) => check.expected === check.actual)).toBe(true)
  expect(suggest(repaired, "month")).toEqual([])
  for (const check of checks(repaired)) {
    expect(check.ref.text.length).toBeGreaterThan(0)
    expect(check.ref.source).toBe(repaired[check.ref.file])
  }
})

it("never runs unknown source or reports a passing check for arbitrary text", () => {
  const fixed = apply(initial, suggest(initial, "weekend")[0])
  for (const file of ["estimate", "calendar", "tests"] as const) {
    const altered = { ...fixed, [file]: fixed[file] + "\nthrow Error('must never run')" }
    expect(checks(altered)).toMatchObject([{ actual: "—", ref: { file } }])
  }
  const annotated = { ...fixed, estimate: "// note\n" + fixed.estimate }
  expect(checks(annotated)[0].actual).toBe("2025-03-11")
})

it("keeps code indentation outside a mouse selection that starts directly on the loop", () => {
  const [patch] = suggest(initial, "weekend")
  const start = initial.estimate.indexOf("for (")
  const [selected] = suggest(
    initial,
    "weekend",
    reference(initial, "estimate", start, patch.start + patch.before.length),
  )
  expect(selected.start).toBe(start)
  expect(apply(initial, selected)).toEqual(apply(initial, patch))
})

it("does not add duplicate cases or misplace a check after a manual edit", () => {
  const [tests] = suggest(initial, "tests")
  const expanded = apply(initial, tests)
  expect(apply(expanded, tests)).toBe(expanded)
  const edited = { ...expanded, tests: expanded.tests.replace("2025-04-02", "2025-04-03") }
  expect(suggest(edited, "tests")).toEqual([])
  const indented = {
    ...initial,
    estimate: initial.estimate.replace("    date = nextDay", "      date = nextDay"),
  }
  const [check] = checks(indented)
  expect(check.ref.text).toContain("date = nextDay")
})
