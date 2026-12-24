import {
  initial,
  models,
  ordered,
  price,
  run,
  seed,
  sum,
  type Ability,
  type Config,
  type ModelId,
  type RecordItem,
} from "./engine"

export const abilities: Ability[] = ["json", "vision", "tools", "reason"]
export type Sort = "default" | "estimate" | "latency" | "size"
export type Preset = "digest" | "receipts" | "toolbox"
export const presets: Preset[] = ["digest", "receipts", "toolbox"]
export const flip = <T>(list: T[], id: T) =>
  list.includes(id) ? list.filter((item) => item !== id) : [...list, id]

export function profile(current: Config, preset: Preset): Config {
  if (preset === "receipts") return { ...current, required: ["json", "vision"], input: 4800, output: 800 }
  if (preset === "toolbox") return { ...current, required: ["tools"], input: 34000, output: 4500 }
  return { ...current, required: [...initial.required], input: initial.input, output: initial.output }
}
export function parseLimit(text: string) {
  if (!/^\d{1,3}(?:\.\d{1,9})?$/.test(text)) return null
  const [whole, cents = ""] = text.split(".")
  return Number(whole) * 1e9 + Number(cents.padEnd(9, "0"))
}
export function parseTokens(text: string) {
  const number = Number(text)
  return /^\d{1,7}$/.test(text) && number > 0 && number <= 1e6 ? number : null
}
export function matching(config: Config, query: string, sort: Sort) {
  const text = query.trim().toLowerCase()
  const matches = models.filter(
    (m) =>
      config.required.every((a) => m.abilities.includes(a)) &&
      [m.name, m.provider, m.id].join(" ").toLowerCase().includes(text),
  )
  if (sort === "default") return matches
  return matches.sort((a, b) =>
    sort === "size"
      ? b.context - a.context
      : sort === "latency"
        ? a.latency - b.latency
        : price(a.id, config) - price(b.id, config),
  )
}
export function move(config: Config, id: ModelId, by: number): Config {
  const queue = ordered(config),
    from = queue.indexOf(id),
    to = from + by
  if (from < 0 || to < 0 || to >= queue.length || by === 0) return config
  const rest = queue.filter((x) => x !== id)
  return { ...config, sort: "custom", queue: [...rest.slice(0, to), id, ...rest.slice(to)] }
}

type State = { records: RecordItem[]; active: RecordItem | null; step: number; receipt: RecordItem | null }
type Action =
  { type: "begin"; config: Config } | { type: "tick"; id: number } | { type: "stop" | "dismiss" }
export function startState(): State {
  return { records: seed(), active: null, step: 0, receipt: null }
}
export function view(s: State) {
  const r = s.active
  return r ? run(r.id, r.config, r.spentBefore, s.step) : s.receipt
}
function record(s: State, item: RecordItem) {
  return { records: [...s.records, item], receipt: item, active: null, step: 0 }
}
export function reducer(s: State, a: Action): State {
  if (!s.active) {
    if (a.type === "dismiss") return { ...s, receipt: null }
    if (a.type !== "begin" || !a.config.queue.length) return s
    const active = run((s.records.at(-1)?.id ?? 0) + 1, a.config, sum(s.records))
    return { ...s, receipt: null, active, step: 0 }
  }
  if (a.type === "stop") return record(s, view(s)!)
  if (a.type !== "tick" || a.id !== s.active.id) return s
  return s.step + 1 >= s.active.attempts.length ? record(s, s.active) : { ...s, step: s.step + 1 }
}
