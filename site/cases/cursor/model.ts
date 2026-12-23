export type FileId = "estimate" | "calendar" | "tests"
export type Docs = Record<FileId, string>
export type Ref = { file: FileId; start: number; end: number; text: string; source: string }
export type Patch = {
  id: string
  file: FileId
  start: number
  before: string
  after: string
  title: "weekend" | "rename" | "tests" | "month"
}
export type Check = { id: "friday" | "saturday" | "month"; expected: string; actual: string; ref: Ref }
export const files: Docs = {
  estimate: "src/estimate.ts",
  calendar: "src/calendar.ts",
  tests: "tests/estimate.test.ts",
}

const setup = `  const iso = start + "T00:00:00Z"
  let date = new Date(iso)`
const advance = `  for (let n = 0; n < days; n++) {
    date = nextDay(date)
  }`
const weekdays = `  let remaining = days
  while (remaining > 0) {
    date = nextDay(date)
    const day = date.getUTCDay()
    if (day > 0 && day < 6) remaining--
  }`
const currentMonth = `  const day = date.toISOString().slice(8, 10)
  return start.slice(0, 8) + day`
const arrivalMonth = `  return date.toISOString().slice(0, 10)`
const friday = `it("ships on Friday", () => {
  const eta = estimate("2025-03-07")
  expect(eta).toBe("2025-03-11")
})`
const extraTests = `it("ships on Saturday", () => {
  const eta = estimate("2025-03-08")
  expect(eta).toBe("2025-03-11")
})

it("crosses a month boundary", () => {
  const eta = estimate("2025-03-31")
  expect(eta).toBe("2025-04-02")
})`

export const initial: Docs = {
  estimate: `import { nextDay, dateKey } from "./calendar"

type Service = "express" | "ground"

// Transit times in business days
const transit: Record<Service, number> = {
  express: 1,
  ground: 2,
}

export function estimate(
  start: string,
  service: Service = "ground",
): string {
${setup}
  const days = transit[service]

${advance}

  return dateKey(start, date)
}`,
  calendar: `const DAY_MS = 24 * 60 * 60 * 1000

export function nextDay(date: Date): Date {
  return new Date(date.getTime() + DAY_MS)
}

export function dateKey(
  start: string,
  date: Date,
): string {
  if (Number.isNaN(date.getTime())) return start

${currentMonth}
}`,
  tests: `import { it, expect } from "vitest"
import { estimate } from "../src/estimate"

${friday}`,
}

export function reference(docs: Docs, file: FileId, start = 0, end = docs[file].length): Ref {
  const source = docs[file]
  const from = Math.max(0, Math.min(source.length, Math.trunc(start) || 0))
  const to = Math.max(from, Math.min(source.length, Math.trunc(end) || 0))
  return { file, start: from, end: to, source, text: source.slice(from, to) }
}

export function location(ref: Ref): string {
  const first = ref.source.slice(0, ref.start).split("\n").length
  const last = first + ref.text.replace(/\n$/, "").split("\n").length - 1
  const basename = files[ref.file].split("/").at(-1)
  return basename + ":" + first + (last === first ? "" : "–" + last)
}

export function target(docs: Docs): Ref {
  const start = docs.estimate.indexOf("export function estimate(")
  if (start < 0) return reference(docs, "estimate", 0, 0)
  const end = docs.estimate.indexOf("\n}", start)
  return reference(docs, "estimate", start, end < 0 ? start : end + 2)
}

const edits = {
  weekend: { file: "estimate", before: advance, after: weekdays },
  // Equal length keeps the second hunk's offset stable in either order.
  rename: { file: "estimate", before: setup, after: setup.replaceAll("iso", "utc") },
  tests: { file: "tests", before: friday, after: friday + "\n\n" + extraTests },
  month: { file: "calendar", before: currentMonth, after: arrivalMonth },
} as const

export function suggest(docs: Docs, intent: "weekend" | "tests" | "month", selection?: Ref): Patch[] {
  function candidate(title: Patch["title"]): Patch[] {
    const edit = edits[title]
    const source = docs[edit.file]
    const range = selection ?? reference(docs, edit.file)
    if (range.file !== edit.file || range.source !== source) return []
    if (title === "tests" && signature(source) !== signature(initial.tests)) return []
    // Leave indentation outside the hunk so selecting the first token is sufficient.
    const before = edit.before.trimStart()
    const after = edit.after.trimStart()
    const start = source.indexOf(before, range.start)
    if (start < 0 || start + before.length > range.end) return []
    return [{ id: title, start, title, file: edit.file, before, after }]
  }
  const primary = candidate(intent)
  return intent === "weekend" && primary.length ? [...primary, ...candidate("rename")] : primary
}

export function apply(docs: Docs, patch: Patch): Docs {
  const { file, start, before, after } = patch
  const source = docs[file]
  if (!Number.isInteger(start) || start < 0 || !before || !source.startsWith(before, start)) return docs
  if (patch.title === "tests" && signature(source) !== signature(initial.tests)) return docs
  return { ...docs, [file]: source.slice(0, start) + after + source.slice(start + before.length) }
}

// Interpret only exact local templates. No pasted code is compiled or run.
function signature(source: string) {
  return source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("//"))
    .join("\n")
}
function recognized(docs: Docs, file: FileId, changes: readonly Patch["title"][]) {
  const expected = changes.reduce((code, title) => {
    const { before, after } = edits[title]
    return docs[file].includes(after) ? code.replace(before, after) : code
  }, initial[file])
  return signature(expected) === signature(docs[file])
}

const examples = [
  { id: "friday", start: "2025-03-07", expected: "2025-03-11" },
  { id: "saturday", start: "2025-03-08", expected: "2025-03-11" },
  { id: "month", start: "2025-03-31", expected: "2025-04-02" },
] as const

function arrival(start: string, skipWeekends: boolean, rollover: boolean) {
  let date = new Date(start)
  let remaining = 2
  while (remaining > 0) {
    date = new Date(date.getTime() + 86_400_000)
    const day = date.getUTCDay()
    if (!skipWeekends || (day > 0 && day < 6)) remaining--
  }
  const iso = date.toISOString()
  return rollover ? iso.slice(0, 10) : start.slice(0, 8) + iso.slice(8, 10)
}

export function checks(docs: Docs): Check[] {
  const unknown: FileId | undefined = !recognized(docs, "estimate", ["weekend", "rename"])
    ? "estimate"
    : !recognized(docs, "calendar", ["month"])
      ? "calendar"
      : !recognized(docs, "tests", ["tests"])
        ? "tests"
        : undefined
  const skipWeekends = docs.estimate.includes(weekdays)
  const rollover = docs.calendar.includes(arrivalMonth)
  const available = docs.tests.includes(extraTests) ? examples : examples.slice(0, 1)
  return available.map(({ id, start, expected }) => {
    const file = id === "month" ? "calendar" : "estimate"
    const code =
      file === "calendar" ? (rollover ? arrivalMonth : currentMonth) : skipWeekends ? weekdays : advance
    const index = docs[file].indexOf(code)
    const ref = index < 0 ? reference(docs, file) : reference(docs, file, index, index + code.length)
    return {
      id,
      expected,
      actual: unknown ? "—" : arrival(start, skipWeekends, rollover),
      ref: unknown ? reference(docs, unknown) : ref,
    }
  })
}
