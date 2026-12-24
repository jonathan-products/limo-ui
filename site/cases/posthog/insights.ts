import type { DateRangeComparisonMode } from "@limo-ui/react"
import type { Locale } from "../../i18n"
import { initial, prior, type Query } from "./engine"
import type { Words } from "./copy"

export type Reference = {
  id: number
  name: string
  example?: "mobileSample" | "partnerSample"
  query: Query
}
export type Settings = {
  query: Query
  tab: "activation" | "retention"
  mode: DateRangeComparisonMode
  relative: boolean
  volume: boolean
  group: Facet
  stage: number
  cohort: { from: string; week: number }
  reference: Reference | null
}
export type View = Settings & Reference
export const defaults: Settings = {
  query: initial,
  tab: "activation",
  mode: "previous-period",
  relative: false,
  volume: false,
  group: "channel",
  stage: 2,
  cohort: { from: "", week: 0 },
  reference: null,
}
export const samples: View[] = [
  { ...defaults, id: 1, name: "", example: "mobileSample", query: { ...initial, device: "mobile" } },
  { ...defaults, id: 2, name: "", example: "partnerSample", query: { ...initial, channel: "referral" } },
]
export function nameOf(v: Reference, t: Words) {
  return v.example ? t[v.example] : v.name
}
export function snapshot(v: Reference): Reference {
  return { id: v.id, name: v.name, example: v.example, query: { ...v.query } }
}
export function createView(s: Settings, id: number, name: string): View {
  return {
    id,
    name: name.trim(),
    query: { ...s.query },
    tab: s.tab,
    mode: s.mode,
    relative: s.relative,
    volume: s.volume,
    stage: s.stage,
    group: s.group,
    cohort: { ...s.cohort },
    reference: s.reference && snapshot(s.reference),
  }
}
export function validate(draft: string, names: string[]) {
  const name = draft.trim().normalize("NFKC").toLowerCase()
  if (!name) return "required"
  if (draft.trim().length > 60) return "long"
  return names.some((n) => n.normalize("NFKC").toLowerCase() === name) ? "duplicate" : null
}
export function compare(s: Settings, reference: Reference | null) {
  return reference?.query ?? prior(s.query, s.mode)
}
export function dateKey(d: Date) {
  return [
    String(d.getFullYear()),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-")
}
export function day(ymd: string) {
  const [year, month, d] = ymd.split("-").map(Number)
  return new Date(year, month - 1, d)
}
export function range(q: Query, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).formatRange(
    day(q.from),
    day(q.to),
  )
}
export function rate(counts: number[], i: number, relative = false) {
  const base = counts[relative && i ? i - 1 : 0]
  return base ? (100 * counts[i]) / base : null
}
export function lost(groups: string[][], i: number) {
  if (i === 0) return []
  const reached = new Set(groups[i])
  return groups[i - 1].filter((id) => !reached.has(id))
}
export function decimal(v: number) {
  return String(Number(v.toFixed(1)))
}
export function formatRate(v: number | null) {
  return v === null ? "—" : decimal(v) + "%"
}
export function delta(a: number, b: number) {
  const diff = Number((a - b).toFixed(1))
  return diff === 0 ? "0" : (diff > 0 ? "+" : "−") + Math.abs(diff)
}
export const facets = {
  device: ["desktop", "mobile"],
  plan: ["solo", "studio"],
  channel: ["organic", "referral", "campaign"],
} as const
export type Facet = keyof typeof facets
export function filters(q: Query, t: Words) {
  return [
    q.device === "all" ? t.allDevice : t[q.device],
    q.channel === "all" ? t.allChannel : t[q.channel],
    q.plan === "all" ? t.allPlan : t[q.plan],
    t.days(q.window),
  ].join(" · ")
}
