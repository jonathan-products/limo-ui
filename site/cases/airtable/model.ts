import type { DataSort, FilterRule } from "@limo-ui/react"
import type { Locale } from "../../i18n"

export const stages = ["draft", "review", "ready", "live"] as const
export const channels = ["journal", "video", "audio", "letter"] as const
export const owners = ["Nia", "Theo", "Yuna", "Sam"] as const
export type Story = {
  id: string
  title: string
  owner: (typeof owners)[number]
  stage: (typeof stages)[number]
  channel: (typeof channels)[number]
  date: string
}
export type Stack = "stage" | "owner" | "channel"
export type View = {
  layout: "grid" | "board"
  group: Stack | "none"
  stage: Story["stage"] | ""
  channel: Story["channel"] | ""
  search: string
  rules: readonly FilterRule[]
  sort: DataSort | null
}
export const base: View = {
  layout: "grid",
  group: "none",
  stage: "",
  channel: "",
  rules: [],
  search: "",
  sort: null,
}
export const presets = {
  library: base,
  pipeline: { ...base, layout: "board", group: "stage" },
  checking: { ...base, stage: "review" },
  byChannel: { ...base, group: "channel" },
  byWriter: { ...base, layout: "board", group: "owner" },
} as const
export type Saved = { id: string; settings: View; name: string }
const seed: readonly [string, string, Story["owner"], Story["channel"], Story["stage"]][] = [
  ["The last lighthouse", "最后一座灯塔", "Nia", "journal", "review"],
  ["A Sunday in Porto", "波尔图的星期日", "Theo", "video", "ready"],
  ["Field recordings: dunes", "沙丘的声音", "Yuna", "audio", "draft"],
  ["Postcards from Kyoto", "来自京都的明信片", "Sam", "letter", "live"],
  ["An atlas of city gardens", "城市花园图鉴", "Yuna", "journal", "review"],
  ["After the monsoon", "季风过后", "Nia", "video", "draft"],
  ["The ceramic trail", "寻访陶瓷之路", "Sam", "journal", "ready"],
  ["Between two tides", "两次潮汐之间", "Theo", "audio", "live"],
  ["Small town bakeries", "小镇面包店", "Sam", "letter", "draft"],
  ["Overnight by rail", "夜行列车", "Theo", "journal", "review"],
  ["Winter swimmers", "冬泳的人们", "Nia", "video", "live"],
  ["A letter from the ferry", "渡轮来信", "Yuna", "letter", "ready"],
  ["Desert after dark", "入夜后的沙漠", "Nia", "audio", "ready"],
  ["Tracing the old canals", "追溯古运河", "Sam", "video", "review"],
  ["Five coastal walks", "五条海岸步道", "Yuna", "letter", "draft"],
  ["The early market", "清晨的集市", "Theo", "audio", "live"],
]
type Snapshot = readonly Story[]
export type History = { rows: Snapshot; past: readonly Snapshot[]; future: readonly Snapshot[] }
export const initial: History = {
  rows: seed.map(([title, , owner, channel, stage], i) => ({
    id: "p" + (i + 1),
    title,
    owner,
    channel,
    stage,
    date: "2027-04-" + String(3 + i).padStart(2, "0"),
  })),
  past: [],
  future: [],
}
export function headline(row: Story, locale: Locale) {
  const source = seed[Number(row.id.slice(1)) - 1]
  return locale === "zh-CN" && source?.[0] === row.title ? source[1] : row.title
}
export function check(row: Story) {
  if (!row.title.trim() || row.title.trim().length > 80) return "badTitle"
  const day = Date.parse(row.date + "T00:00:00Z")
  if (
    !Number.isFinite(day) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
    new Date(day).toISOString().slice(0, 10) !== row.date ||
    row.date.startsWith("0000")
  )
    return "badDate"
  if (!owners.includes(row.owner) || !channels.includes(row.channel) || !stages.includes(row.stage))
    return "badField"
}
export function update(state: History, ids: readonly string[], patch: Partial<Story>): History {
  const selected = state.rows.filter((r) => ids.includes(r.id))
  if (selected.length !== ids.length || (!ids.length && patch.id !== "")) return state
  const edits = ids.length
    ? selected.map((r) => ({ ...r, ...patch, id: r.id }))
    : [{ ...patch, id: "p" + (state.rows.length + 1) } as Story]
  if (edits.some((row) => typeof row.title !== "string" || check(row))) return state
  const changes = edits.map((r) => ({ ...r, title: r.title.trim() }))
  const rows = ids.length
    ? state.rows.map((row) => changes.find((r) => r.id === row.id) ?? row)
    : [...changes, ...state.rows]
  if (
    ids.length &&
    !changes.some((r, i) =>
      Object.keys(r).some((key) => r[key as keyof Story] !== selected[i][key as keyof Story]),
    )
  )
    return state
  return { rows, past: [state.rows, ...state.past.slice(0, 49)], future: [] }
}
export function step(state: History, direction: "undo" | "redo"): History {
  const undo = direction === "undo"
  const [rows, ...rest] = undo ? state.past : state.future
  if (!rows) return state
  return undo
    ? { rows, past: rest, future: [state.rows, ...state.future] }
    : { rows, past: [state.rows, ...state.past], future: rest }
}
const text = (v: string) => v.toLowerCase().trim()
function matches(row: Story, rule: FilterRule) {
  const values = rule.field === "title" ? [row.title, headline(row, "zh-CN")] : [row.owner]
  const query = text(rule.value)
  if (!query) return true
  if (rule.operator === "contains") return values.some((v) => text(v).includes(query))
  const equal = values.some((v) => text(v) === query)
  return rule.operator === "equals" ? equal : !equal
}
export function rank(row: Story, key: string, locale: Locale) {
  if (key === "stage") return stages.indexOf(row.stage)
  if (key === "title") return headline(row, locale)
  return key === "channel" ? channels.indexOf(row.channel) : key === "date" ? row.date : row.owner
}
export function visible(rows: Snapshot, view: View, locale: Locale = "en") {
  const { stage, channel, rules, sort, search } = view
  const query = text(search)
  const found = rows.filter(
    (r) =>
      (!stage || r.stage === stage) &&
      (!channel || r.channel === channel) &&
      (!query || [r.owner, r.title, headline(r, "zh-CN")].some((v) => text(v).includes(query))) &&
      rules.every((rule) => matches(r, rule)),
  )
  if (!sort) return found
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })
  return [...found].sort(
    (a, b) =>
      collator.compare(String(rank(a, sort.column, locale)), String(rank(b, sort.column, locale))) *
      (sort.direction === "descending" ? -1 : 1),
  )
}
export const options = { owner: owners, stage: stages, channel: channels }
export function groupRows(rows: Snapshot, group: View["group"]) {
  if (group === "none") return [{ id: "none" as const, rows }]
  return options[group].map((id) => ({ id, rows: rows.filter((r) => r[group] === id) }))
}
