// Fixture rates are dollars per million tokens. The ledger stores integer nanodollars.
export type ModelId = "swift" | "slate" | "prism" | "nova" | "cove" | "orbit"
export type Ability = "json" | "vision" | "tools" | "reason"
export type Model = {
  id: ModelId
  name: string
  provider: string
  input: number
  output: number
  latency: number
  context: number
  abilities: Ability[]
}

export type Config = {
  input: number
  output: number
  required: Ability[]
  queue: ModelId[]
  sort: "custom" | "cost" | "speed"
  fallback: boolean
  fault: "none" | "rate" | "outage"
  limit: number
}
type Exclusion = "unsupported" | "context" | "budget"
export type Outcome = "ok" | "rate" | "outage" | Exclusion
export type Attempt = { id: ModelId; outcome: Outcome; estimate: number; elapsed: number }
export type RecordItem = {
  id: number
  config: Config
  attempts: Attempt[]
  paid: number
  elapsed: number
  status: "success" | "failed" | "blocked" | "stopped"
  spentBefore: number
}

export const models: Model[] = [
  {
    id: "slate",
    name: "Slate 3.1",
    provider: "Crag Labs",
    input: 0.75,
    output: 3,
    latency: 480,
    context: 131072,
    abilities: ["json", "tools"],
  },
  {
    id: "swift",
    name: "Swift Mini",
    provider: "Finchworks",
    input: 0.15,
    output: 0.6,
    latency: 230,
    context: 32768,
    abilities: ["json"],
  },
  {
    id: "prism",
    name: "Prism XL",
    provider: "Luma Ridge",
    input: 2.5,
    output: 10,
    latency: 145,
    context: 262144,
    abilities: ["json", "vision", "tools"],
  },
  {
    id: "nova",
    name: "Nova Edge",
    provider: "Luma Ridge",
    input: 0.4,
    output: 1.6,
    latency: 320,
    context: 65536,
    abilities: ["json", "vision", "tools"],
  },
  {
    id: "cove",
    name: "Cove 2",
    provider: "Finchworks",
    input: 0.08,
    output: 0.32,
    latency: 110,
    context: 8192,
    abilities: ["tools"],
  },
  {
    id: "orbit",
    name: "Orbit R1",
    provider: "Oak Signal",
    input: 1.5,
    output: 6,
    latency: 835,
    context: 131072,
    abilities: ["json", "reason", "tools"],
  },
]
export const initial: Config = {
  input: 12000,
  output: 2000,
  required: ["json"],
  queue: ["slate", "swift", "prism"],
  sort: "custom",
  fallback: true,
  fault: "rate",
  limit: 500_000_000,
}
export function model(id: ModelId): Model {
  const match = models.find((item) => item.id === id)
  if (!match) throw new RangeError("model")
  return match
}

const valid = (value: number) => Number.isSafeInteger(value) && value >= 0
const tokens = (value: number) => valid(value) && value > 0
export function price(id: ModelId, config: Config): number {
  const rates = model(id)
  // $1/M = 1000 nanodollars per token. Convert both rates before multiplying.
  const amount =
    config.input * Math.round(rates.input * 1000) + config.output * Math.round(rates.output * 1000)
  return valid(config.input) && valid(config.output) && valid(amount) ? amount : 0
}
export function money(nano: number): string {
  if (!Number.isSafeInteger(nano)) return "—"
  const digits = Math.abs(nano).toString().padStart(10, "0")
  const fraction = digits.slice(-9).replace(/0+$/, "").padEnd(2, "0")
  return (nano < 0 ? "−$" : "$") + digits.slice(0, -9) + "." + fraction
}
export function ordered(config: Config): ModelId[] {
  const ids = Array.from(new Set(config.queue))
  if (config.sort === "cost") return ids.sort((a, b) => price(a, config) - price(b, config))
  if (config.sort === "speed") return ids.sort((a, b) => model(a).latency - model(b).latency)
  return ids
}
export function excluded(id: ModelId, config: Config, spent: number): Exclusion | null {
  const m = model(id)
  if (!config.required.every((feature) => m.abilities.includes(feature))) return "unsupported"
  if (!tokens(config.input) || !tokens(config.output) || config.input + config.output > m.context)
    return "context"
  if (!valid(spent) || !valid(config.limit) || price(id, config) > config.limit - spent) return "budget"
  return null
}

export function route(config: Config, spent: number): Attempt[] {
  const candidates = ordered(config)
  const chain = config.fallback ? candidates : candidates.slice(0, 1)
  let attempts: Attempt[] = []
  for (const id of chain) {
    const fault =
      config.fault === "rate" && attempts.some((a) => a.outcome === "rate") ? "none" : config.fault
    const outcome = excluded(id, config, spent) ?? (fault === "none" ? "ok" : fault)
    const elapsed =
      outcome === "ok" ? model(id).latency : outcome === "rate" ? 85 : outcome === "outage" ? 1500 : 0
    attempts = [...attempts, { id, outcome, elapsed, estimate: price(id, config) }]
    if (outcome === "ok") break
  }
  return attempts
}
export function run(id: number, config: Config, spent: number, stopAfter?: number): RecordItem {
  const path = route(config, spent)
  const stopped = stopAfter !== undefined && stopAfter < path.length
  const attempts = stopped ? path.slice(0, Math.max(0, stopAfter)) : path
  const success = attempts.find((a) => a.outcome === "ok")
  const failed = attempts.some((a) => a.outcome === "rate" || a.outcome === "outage")
  return {
    id,
    config: { ...config, required: [...config.required], queue: [...config.queue] },
    attempts,
    paid: success?.estimate ?? 0,
    elapsed: attempts.reduce((time, a) => time + a.elapsed, 0),
    status: stopped ? "stopped" : success ? "success" : failed ? "failed" : "blocked",
    spentBefore: spent,
  }
}
export function sum(records: RecordItem[]): number {
  return records.reduce((n, r) => n + r.paid, 0)
}

const history: Partial<Config>[] = [
  {},
  { sort: "cost" },
  { sort: "speed", required: ["vision"] },
  { queue: ["nova", "prism"], required: ["vision", "tools"], input: 6000, output: 1000 },
  { queue: ["cove"], required: ["tools"], input: 4000, output: 500 },
  { fault: "outage" },
  { queue: ["orbit", "slate"], required: ["reason"], input: 8000, output: 1200 },
  { limit: 94_000_000 },
  { queue: ["swift", "slate"], input: 28000, output: 1000 },
  { fallback: false, fault: "rate" },
  { input: 24000, output: 4000 },
  { fault: "rate" },
  { queue: ["orbit", "swift"], required: ["tools"] },
]

export function seed(): RecordItem[] {
  return history.reduce<RecordItem[]>(
    (rows, entry) => [...rows, run(rows.length + 1, { ...initial, fault: "none", ...entry }, sum(rows))],
    [],
  )
}
