import { fixtures, issues, now, sample, versions, type Sample, type Issue, type Release } from "./fixtures"
export { now }
const spans = { "1h": 3600000, "24h": 86400000, "7d": 604800000 }
export type RangeKey = keyof typeof spans
export type Status = "open" | "ignored" | "resolved" | "regressed"
export type Team = "nobody" | "checkout" | "catalog" | "platform"
export type Entry = {
  action: Status | "muted" | "received" | "assign"
  time: number
  team?: Team
  release?: Release
}
type RecordState = { team: Team; status: Status; history: Entry[] }
type State = {
  events: Sample[]
  clock: number
  records: Record<string, RecordState>
  maps: Record<Release, boolean>
}
export function signature(e: Sample) {
  const f = e.issue.frames[0]
  return [e.issue.type, f.file, f.fn].join(" · ")
}
export function collect(events: Sample[]) {
  const groups = new Map<string, { issue: Issue; events: Sample[] }>()
  for (const e of events) {
    const key = signature(e)
    const group = groups.get(key)
    if (group) group.events.push(e)
    else groups.set(key, { issue: e.issue, events: [e] })
  }
  return [...groups.values()].sort((a, b) => b.events.length - a.events.length)
}
export const users = (events: Sample[]) => new Set(events.map((e) => e.visitor)).size
export function scoped(events: Sample[], range: RangeKey, release: string, clock: number) {
  return events.filter(
    (e) => (release === "all" || e.release === release) && e.time > clock - spans[range] && e.time <= clock,
  )
}
export const stamp = (time: number) => new Date(time).toISOString().slice(5, 19).replace("T", " ")
export function bins(events: Sample[], range: RangeKey, clock: number) {
  const count = range === "7d" ? 14 : 12
  const step = spans[range] / count
  return Array.from({ length: count }, (_, i) => {
    const start = clock - spans[range] + i * step + 1
    const rows = events.filter((e) => e.time >= start && e.time < start + step)
    const fmt = (n: number) => stamp(n).slice(range === "7d" ? 0 : 6, 11)
    return {
      id: String(i),
      start,
      rows,
      label: fmt(start) + " – " + fmt(start + step - 1),
      value: rows.length,
    }
  })
}
export function initial(): State {
  const events = fixtures()
  const records = Object.fromEntries(
    issues.map((issue) => {
      const group = events.filter((e) => e.issue === issue)
      const first = group.at(-1)!
      const history: Entry[] = [{ action: "open", release: first.release, time: first.time }]
      if (issue.id === "BOX-184")
        history.unshift(
          {
            action: "regressed",
            release: "4.8.0",
            time: group.filter((e) => e.release === "4.8.0").at(-1)!.time,
          },
          { action: "resolved", release: "4.7.2", time: now - 19 * 3600000 },
        )
      if (issue.id === "BOX-118") history.unshift({ action: "ignored", time: now - 10 * 3600000 })
      if (issue.id === "BOX-103") history.unshift({ action: "resolved", time: now - 24 * 3600000 })
      const record: RecordState = {
        team: issue.id === "BOX-156" ? "platform" : "nobody",
        history,
        status: history[0].action as Status,
      }
      return [issue.id, record]
    }),
  )
  return { clock: now, events, records, maps: { "4.7.1": false, "4.7.2": true, "4.8.0": true } }
}
export type Action =
  | { type: "repair"; release: Release }
  | { id: string; type: "resolve" | "ignore" | "restore" | "simulate" }
  | { id: string; type: "assign"; team: Team }
export function reducer(s: State, a: Action): State {
  if (a.type === "repair") return { ...s, maps: { ...s.maps, [a.release]: true } }
  const old = s.records[a.id]
  const issue = issues.find((i) => i.id === a.id)
  if (!issue || !old) return s
  const clock = s.clock + 1000
  const event =
    a.type === "simulate" ? sample(issue, 10000 + s.events.length, clock, versions[0]) : undefined
  const team = a.type === "assign" ? a.team : old.team
  const status =
    a.type === "simulate"
      ? old.status === "resolved"
        ? "regressed"
        : old.status
      : a.type === "assign"
        ? old.status
        : ({ resolve: "resolved", ignore: "ignored", restore: "open" } as const)[a.type]
  const action =
    a.type === "assign"
      ? "assign"
      : event && old.status !== "resolved"
        ? status === "ignored"
          ? "muted"
          : "received"
        : status
  const entry: Entry = {
    time: clock,
    action,
    team: a.type === "assign" ? team : undefined,
    release: event?.release,
  }
  return {
    events: event ? [event, ...s.events] : s.events,
    clock,
    maps: s.maps,
    records: { ...s.records, [a.id]: { status, team, history: [entry, ...old.history] } },
  }
}
export type Workspace = State
export type Group = ReturnType<typeof collect>[number]
