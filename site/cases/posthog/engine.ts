// UTC calendar dates determine membership. Funnel windows use exact elapsed hours.
export type Step = "signup" | "show" | "upload" | "publish"
export const steps: Step[] = ["signup", "show", "upload", "publish"]
export type Query = {
  from: string
  to: string
  device: "all" | "desktop" | "mobile"
  channel: "all" | "organic" | "referral" | "campaign"
  plan: "all" | "solo" | "studio"
  window: 1 | 3 | 7
}
export const initial: Query = {
  from: "2026-05-04",
  to: "2026-05-31",
  device: "all",
  channel: "all",
  plan: "all",
  window: 7,
}
export type Person = {
  id: string
  device: Exclude<Query["device"], "all">
  channel: Exclude<Query["channel"], "all">
  plan: Exclude<Query["plan"], "all">
  events: { step: Step | "edit"; at: string }[]
}
export type Cohort = {
  from: string
  to: string
  ids: string[]
  size: number
  values: (number | null)[]
  members: (string[] | null)[]
}
export type Summary = {
  counts: number[]
  people: string[][]
  medianHours: (number | null)[]
  cohorts: Cohort[]
}
const hour = 3_600_000
const day = 24 * hour
const rollout = Date.parse("2026-05-01")
const cutoff = Date.parse("2026-06-08T00:00:00Z")
const date = (ms: number) => new Date(ms).toISOString().slice(0, 10)
function calendar(q: Query) {
  const start = Date.parse(q.from)
  const end = Date.parse(q.to)
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    date(start) !== q.from ||
    date(end) !== q.to ||
    end < start ||
    !["all", "desktop", "mobile"].includes(q.device) ||
    !["all", "solo", "studio"].includes(q.plan) ||
    !["all", "organic", "referral", "campaign"].includes(q.channel) ||
    ![1, 3, 7].includes(q.window)
  ) {
    throw new RangeError("Invalid query")
  }
  return { start, end }
}
function lastYear(ms: number) {
  const current = new Date(ms)
  const year = current.getUTCFullYear() - 1
  const month = current.getUTCMonth()
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return date(Date.UTC(year, month, Math.min(last, current.getUTCDate())))
}
export function prior(q: Query, mode: "previous-period" | "previous-year" | "off"): Query | null {
  if (mode === "off") return null
  const { start, end } = calendar(q)
  if (mode === "previous-year") return { ...q, from: lastYear(start), to: lastYear(end) }
  return { ...q, from: date(start - (end - start + day)), to: date(start - day) }
}

// A stable pseudorandom sample by day, person and draw. Reordering the query never changes a journey.
function sample(seed: number, draw: number) {
  const x = Math.imul(seed + Math.imul(draw, 0x9e3779b9), 0x45d9f3b)
  const mix = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((mix ^ (mix >>> 16)) >>> 0) / 4294967296
}
function simulate(start: number, index: number): Person {
  const seed = (start / day) * 100 + index
  const roll = (n: number) => sample(seed, n)
  const channel = (["organic", "referral", "campaign"] as const)[index % 3]
  const device = Math.floor(index / 3) % 3 === 2 ? "mobile" : "desktop"
  const plan = Math.floor(index / 3) % 3 === 1 ? "studio" : "solo"
  const modern = start >= rollout
  const intent =
    (plan === "studio" ? 0.09 : 0) + (channel === "referral" ? 0.06 : channel === "campaign" ? -0.1 : 0)
  const signed = start + Math.floor(roll(1) * 24) * hour
  const event = (step: Step | "edit", offset: number) => ({
    step,
    at: new Date(signed + offset * hour).toISOString(),
  })
  const show = 1 + Math.floor(roll(2) * 14)
  const upload = show + 1 + Math.floor(roll(3) * 32)
  const publish = upload + 1 + Math.floor(roll(4) * 70)
  const created = roll(5) < 0.78 + intent
  const uploaded =
    created && roll(6) < 0.68 + intent + (modern ? 0.1 : 0) - (device === "mobile" ? 0.25 : 0)
  const published = uploaded && roll(7) < 0.74 + intent
  const returns = [1, 2, 3, 4].flatMap((week) => {
    const chance = 0.34 - 0.055 * week + intent + (published ? 0.29 : 0) + (modern ? 0.05 : 0)
    return roll(10 + week) < chance ? [event("edit", week * 168 + Math.floor(roll(20 + week) * 144))] : []
  })
  const events = [
    event("signup", 0),
    ...(created ? [event("show", show)] : []),
    ...(created && roll(8) < 0.3 ? [event("edit", show + 0.5)] : []),
    ...(uploaded ? [event("upload", upload)] : []),
    ...(uploaded && roll(9) < 0.2 ? [event("upload", upload + 0.5)] : []),
    ...(published ? [event("publish", publish)] : []),
    ...returns,
  ].filter((e) => Date.parse(e.at) < cutoff)
  return { id: "P-" + seed, device, plan, channel, events }
}
function sampleRange(from: string, to: string) {
  const start = Date.parse(from)
  return Array.from({ length: (Date.parse(to) - start) / day + 1 }, (_, i) => {
    const at = start + i * day
    const volume = 24 + Math.floor(sample(at / day, 0) * 15) + (at >= rollout ? 6 : 0)
    return Array.from({ length: volume }, (_, index) => simulate(at, index))
  }).flat()
}
const population = [...sampleRange("2025-04-01", "2025-05-31"), ...sampleRange("2026-01-30", "2026-05-31")]
const byId = new Map(population.map((p) => [p.id, p]))
export function person(id: string): Person {
  const p = byId.get(id)
  if (!p) throw new RangeError("Unknown visitor")
  return { ...p, events: p.events.map((e) => ({ ...e })) }
}

type Journey = { id: string; registered: number; elapsed: number[]; returned: number[] }
function journey(p: Person, q: Query, start: number, end: number): Journey[] {
  if (
    (q.device !== "all" && p.device !== q.device) ||
    (q.plan !== "all" && p.plan !== q.plan) ||
    (q.channel !== "all" && p.channel !== q.channel)
  )
    return []
  const signup = p.events.find((e) => e.step === "signup")
  if (!signup) return []
  const time = Date.parse(signup.at)
  if (time < start || time >= end + day) return []
  const registered = Math.floor(time / day) * day
  const elapsed = p.events.reduce<number[]>((path, e) => {
    const hours = (Date.parse(e.at) - time) / hour
    if (hours > q.window * 24 || e.step !== steps[path.length] || hours <= (path.at(-1) ?? -1)) return path
    return [...path, hours]
  }, [])
  const returned = p.events
    .filter((e) => e.step === "edit")
    .map((e) => Math.floor((Date.parse(e.at) - registered) / (7 * day)))
  return [{ id: p.id, registered, elapsed, returned }]
}
function cohort(start: number, end: number, all: Journey[]): Cohort {
  const group = all.filter((j) => j.registered >= start && j.registered <= end)
  // Suppress a partial week for the whole cohort, even if some members already came back.
  const members = [1, 2, 3, 4].map((week) =>
    end + (week + 1) * 7 * day > cutoff
      ? null
      : group.filter((j) => j.returned.includes(week)).map((j) => j.id),
  )
  return {
    from: date(start),
    to: date(end),
    size: group.length,
    ids: group.map((j) => j.id),
    members,
    values: members.map((ids) => ids?.length ?? null),
  }
}
function median(values: number[]) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2
}
// Imported fixtures can split one person's timeline across several records.
// Our generated data already has a single sorted timeline per person.
function timelines(records: readonly Person[]) {
  const groups = new Map<string, Person>()
  for (const p of records) {
    const existing = groups.get(p.id)
    groups.set(p.id, { ...(existing ?? p), events: [...(existing?.events ?? []), ...p.events] })
  }
  return [...groups.values()].map((p) => ({
    ...p,
    events: [...p.events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)),
  }))
}
export function analyze(q: Query, records?: readonly Person[]): Summary {
  const { start, end } = calendar(q)
  const all = (records ? timelines(records) : population).flatMap((p) => journey(p, q, start, end))
  const reached = steps.map((_, index) => all.filter((j) => j.elapsed.length > index))
  const indices = new Set(all.map((j) => Math.floor((j.registered - start) / (7 * day))))
  const cohorts = [...indices]
    .sort((a, b) => a - b)
    .map((i) => {
      const first = start + i * 7 * day
      return cohort(first, Math.min(first + 6 * day, end), all)
    })
  return {
    counts: reached.map((group) => group.length),
    people: reached.map((group) => group.map((j) => j.id)),
    medianHours: reached.map((group, index) => median(group.map((j) => j.elapsed[index]))),
    cohorts,
  }
}
