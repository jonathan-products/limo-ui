export const steps = ["trigger", "normalize", "validate", "route", "standard", "priority"] as const
export type Step = (typeof steps)[number]
export const paths = ["address.postalCode", "shipping.zip", "shipping.region"] as const
export type Path = (typeof paths)[number]
export type Sample = "batch" | "standard" | "empty"
export type Status = "failed" | "success" | "running" | "stopped" | "empty"
export type Order = {
  id: string
  tier: "standard" | "priority"
  address: { postalCode?: string }
  shipping: { city: string; zip: string; region: string }
}
export type Run = {
  id: string
  time: number
  version: number
  path: Path
  trigger: "webhook" | "schedule"
  items: readonly Order[]
  status: Status
  cursor: number
  inserted: readonly string[]
  parent?: string
}
export type State = { history: readonly Run[]; version: number; path: Path; ledger: readonly string[] }
export type Start = { source: Run; original: boolean } | { sample: Sample }
const locations = [
  ["Portland", "97204", "OR"],
  ["Denver", "80202", "CO"],
  ["Seattle", "98101", "WA"],
  ["Austin", "78701", "TX"],
  ["Brooklyn", "11201", "NY"],
  ["Boston", "02108", "MA"],
  ["San Francisco", "94107", "CA"],
  ["Boulder", "80302", "CO"],
  ["Chicago", "60601", "IL"],
  ["San Diego", "92101", "CA"],
  ["Salem", "97301", "OR"],
  ["Phoenix", "85004", "AZ"],
]
function orders(base: number, count: number, missing = -1, standard = false): Order[] {
  return locations.slice(0, count).map(([city, zip, region], i) => ({
    id: "SO-" + (base + i + 1),
    tier: !standard && [1, 6, 10].includes(i) ? "priority" : "standard",
    address: i === missing ? {} : { postalCode: zip },
    shipping: { city, zip, region },
  }))
}
const batches = { batch: orders(7200, 12, 6), standard: orders(8100, 4, -1, true), empty: [] }
export const sample = (name: Sample): readonly Order[] => batches[name]

// Keep paths allowlisted. A mapping never evaluates JavaScript or traverses user keys.
export function read(item: Order, path: Path) {
  if (path === "address.postalCode") return item.address.postalCode
  return path === "shipping.zip" ? item.shipping.zip : item.shipping.region
}
export const validZip = (zip?: string) => !!zip && /^\d{5}$/.test(zip)
export function check(items: readonly Order[], path: Path) {
  const values = items.map((item) => read(item, path))
  return { valid: values.filter(validZip).length, error: values.findIndex((v) => !validZip(v)) }
}
export function save(state: State, items: readonly Order[], path: Path): State {
  if (!items.length || state.path === path || check(items, path).error !== -1) return state
  return { ...state, path, version: state.version + 1 }
}

// cursor counts completed nodes. A failed execution stops on the attempted node.
export function result(run: Run, step: Step) {
  const i = steps.indexOf(step)
  const ran = i < run.cursor
  const failed = run.status === "failed" && step === "validate"
  const status = failed
    ? "failed"
    : ran
      ? "success"
      : run.status !== "running"
        ? "skipped"
        : i === run.cursor
          ? "running"
          : "waiting"
  const branch = step === "standard" || step === "priority"
  const items = branch ? run.items.filter((item) => item.tier === step) : run.items
  const rows = ran || status === "running" ? items : []
  const error = failed ? check(run.items, run.path).error : -1
  return { status, rows, error, output: ran && !failed ? rows.length : 0 } as const
}
export function receipt(run: Run, item: Order) {
  if (run.status === "stopped") return "discarded"
  if (run.status !== "success") return "pending"
  return run.inserted.includes(item.id) ? "inserted" : "duplicate"
}
export const queue = (item: Order) => (item.tier === "standard" ? "fulfillment" : "dispatch")

export function payload(run: Run, step: Step, item: Order, side: "input" | "output") {
  if (step === "trigger" || (step === "normalize" && side === "input")) return item
  const mapped = {
    id: item.id,
    tier: item.tier,
    city: item.shipping.city,
    postalCode: read(item, run.path) ?? null,
  }
  if (step === "normalize" || (step === "validate" && side === "input")) return mapped
  if (step === "validate" && run.status === "failed") return null
  const checked = { ...mapped, valid: validZip(mapped.postalCode ?? undefined) }
  if (step === "validate" || (step === "route" && side === "input")) return checked
  const routed = { ...checked, queue: queue(item) }
  if (step === "route" || side === "input") return routed
  return {
    ...routed,
    write: receipt(run, item),
  }
}

export function duration(run: Run, step: Step) {
  const index = steps.indexOf(step)
  return [375, 460, 675, 380, 590, 465][index] + run.items.length * (index + 1)
}
export const elapsed = (run: Run) =>
  steps.slice(0, run.cursor).reduce((n, step) => n + duration(run, step), 0)

function startRun(
  id: number,
  time: number,
  items: readonly Order[],
  trigger: Run["trigger"],
  version: number,
  path: Path,
  parent?: string,
): Run {
  return {
    id: "EX-" + id,
    time,
    items,
    trigger,
    version,
    path,
    parent,
    status: "running",
    cursor: 0,
    inserted: [],
  }
}
export function begin(state: State, request: Start): State {
  const latest = state.history[0]
  if (latest.status === "running") return state
  const source = "source" in request ? request.source : undefined
  const config = "original" in request && request.original ? request.source : state
  const items = "sample" in request ? sample(request.sample) : request.source.items
  const trigger =
    source?.trigger ?? ("sample" in request && request.sample === "standard" ? "schedule" : "webhook")
  const run = startRun(
    Number(latest.id.slice(3)) + 1,
    latest.time + 63000,
    items,
    trigger,
    config.version,
    config.path,
    source?.id,
  )
  return { ...state, history: [run, ...state.history] }
}
function nextRun(run: Run, ledger: readonly string[]): Run {
  const cursor = run.cursor + 1
  if (!run.items.length) return { ...run, cursor, status: "empty" }
  if (steps[run.cursor] === "validate" && check(run.items, run.path).error >= 0)
    return { ...run, cursor, status: "failed" }
  if (cursor < steps.length) return { ...run, cursor }
  const inserted = [...new Set(run.items.map((item) => item.id))].filter((id) => !ledger.includes(id))
  return { ...run, cursor, status: "success", inserted }
}
export function advance(state: State, id: string): State {
  const [active, ...history] = state.history
  if (active.status !== "running" || active.id !== id) return state
  const run = nextRun(active, state.ledger)
  return { ...state, history: [run, ...history], ledger: [...state.ledger, ...run.inserted] }
}
export function stop(state: State): State {
  const [active, ...history] = state.history
  return active.status === "running"
    ? { ...state, history: [{ ...active, status: "stopped" }, ...history] }
    : state
}
function recorded(
  offset: number,
  items: readonly Order[],
  trigger: Run["trigger"],
  limit = steps.length as number,
) {
  const time = Date.UTC(2026, 3, 18, 14, 32, 16) - (offset * 523 + offset ** 2 * 17) * 1000
  const run = startRun(1042 - offset, time, items, trigger, 3, paths[0])
  const last = steps.slice(0, limit).reduce((r) => (r.status === "running" ? nextRun(r, []) : r), run)
  return last.status === "running" ? { ...last, status: "stopped" as const } : last
}
const history = [
  recorded(0, sample("batch"), "webhook"),
  recorded(1, orders(7100, 8), "schedule"),
  recorded(2, orders(7000, 5, 1), "webhook"),
  recorded(3, orders(6900, 6), "webhook", 2),
  recorded(4, orders(6800, 10), "schedule"),
  recorded(5, [], "webhook"),
  recorded(6, orders(6700, 7), "schedule"),
  recorded(7, orders(6600, 12), "webhook"),
  recorded(8, orders(6500, 9), "webhook"),
  recorded(9, orders(6400, 4), "schedule"),
]
export const initial: State = {
  history,
  version: 3,
  path: paths[0],
  ledger: history.flatMap((r) => r.inserted),
}
