import { copy } from "./copy"
import type { FilterRule, FlameSpan } from "@limo-ui/react"

export type Observation = {
  id: string
  parentId?: string
  name: string
  kind: "Agent" | "Model" | "Tool" | "Span"
  start: number
  duration: number
  input: string
  output: string
  error?: string
  model?: string
  inputTokens: number
  outputTokens: number
  cost: number
}
export type Trace = {
  id: string
  name: string
  time: string
  spans: Observation[]
  duration: number
  tokens: number
  cost: number
  status: "Error" | "Success"
}
export type Rating = "Good" | "Poor"
export type Ratings = Record<string, Rating>

// Fictional USD per million input / output tokens. All intermediate sums use microdollars.
const rates = { "drift-mini": [2, 8], "atlas-core": [4, 16], "atlas-pro": [9, 36] } as const
type Call = {
  name: string
  args: Record<string, unknown>
  result: Record<string, unknown>
  duration: number
  error?: string
}
type Request = {
  id: string
  time: string
  name: string
  prompt: string
  answer: string
  lookup: Call
  context: Call
  planMs: number
  composeMs: number
  usage: [number, number]
  model: "atlas-core" | "atlas-pro"
}

const transfer = {
  name: "Plan island transfer",
  prompt: "I land at Willow Bay at 14:10. Can I reach Gull Island by 17:00 without a car?",
  context: {
    name: "shuttle.routes",
    args: { origin: "Willow Bay", destination: "Pier 4" },
    result: { line: "S2", depart: "14:30", arrive: "14:55" },
    duration: 560,
  },
}
const ferry = { name: "ferry.lookup", args: { from: "Pier 4", to: "Gull Island", after: "14:55" } }
const requests: Request[] = [
  {
    ...transfer,
    id: "tr_8e4c",
    time: "14:32:08",
    lookup: {
      ...ferry,
      duration: 5000,
      error: "Ferry schedule timed out after 5,000 ms. No departure was confirmed.",
      result: { code: "DEADLINE_EXCEEDED", retryable: true },
    },
    answer:
      "The S2 shuttle reaches Pier 4 at 14:55. I couldn’t verify the ferry schedule, so arrival by 17:00 remains unconfirmed.",
    planMs: 740,
    composeMs: 2060,
    usage: [18240, 780],
    model: "atlas-pro",
  },
  {
    ...transfer,
    id: "tr_71bf",
    time: "14:30:46",
    lookup: { ...ferry, duration: 680, result: { vessel: "Petrel", depart: "15:20", arrive: "16:05" } },
    answer:
      "Yes. Take the 14:30 S2 to Pier 4, then the 15:20 Petrel. You’ll reach Gull Island at 16:05 with 55 minutes to spare.",
    planMs: 640,
    composeMs: 1250,
    usage: [3480, 390],
    model: "atlas-core",
  },
  {
    id: "tr_6d93",
    time: "14:28:03",
    name: "Find a quiet hotel",
    prompt: "Find a quiet room near Pine Square for under $140, including fees.",
    lookup: {
      name: "hotel.search",
      args: { district: "Pine Square", maxUSD: 140 },
      result: { property: "Elm House", nightUSD: 120, feeUSD: 12 },
      duration: 1050,
    },
    context: {
      name: "reviews.match",
      args: { district: "Pine Square", tag: "quiet" },
      result: { property: "Elm House", room: "courtyard" },
      duration: 780,
    },
    answer: "A courtyard room at Elm House is $132 including fees. It faces away from the square.",
    planMs: 580,
    composeMs: 1620,
    usage: [5120, 420],
    model: "atlas-core",
  },
  {
    id: "tr_54af",
    time: "14:25:18",
    name: "Compare rail fares",
    prompt: "Is the express to Cedar Hill worth the extra fare from Violet Central?",
    lookup: {
      name: "rail.fares",
      args: { from: "Violet Central", to: "Cedar Hill" },
      result: { localUSD: 24, expressUSD: 36 },
      duration: 810,
    },
    context: {
      name: "rail.times",
      args: { route: "Violet Central – Cedar Hill" },
      result: { localMin: 90, expressMin: 52 },
      duration: 920,
    },
    answer: "The express saves 38 minutes for $12. Choose the local if your schedule is flexible.",
    planMs: 450,
    composeMs: 1050,
    usage: [2860, 260],
    model: "atlas-core",
  },
  {
    id: "tr_1be7",
    time: "14:21:51",
    name: "Check trail access",
    prompt: "Can a stroller reach the lighthouse on Wren Point?",
    lookup: {
      name: "trail.map",
      args: { landmark: "Wren Point" },
      result: { ramp: "West path", lengthKm: 1.5 },
      duration: 450,
    },
    context: {
      name: "parks.alerts",
      args: { park: "Wren Point" },
      result: { closed: ["North steps"] },
      duration: 260,
    },
    answer: "Take the 1.5 km west path to the lighthouse. It has a ramp. The north steps are closed.",
    planMs: 380,
    composeMs: 860,
    usage: [1940, 206],
    model: "atlas-core",
  },
  {
    id: "tr_c031",
    time: "14:17:20",
    name: "Reserve a table",
    prompt: "Can you reserve a window table at Tide Kitchen for four at 19:00?",
    lookup: {
      name: "dining.reserve",
      args: { venue: "Tide Kitchen", guests: 4, time: "19:00" },
      result: { code: "SLOT_TAKEN", confirmed: false },
      duration: 1340,
      error: "The 19:00 table was taken. No reservation was made.",
    },
    context: {
      name: "dining.slots",
      args: { venue: "Tide Kitchen", guests: 4 },
      result: { window: ["19:45", "20:30"] },
      duration: 670,
    },
    answer:
      "I couldn’t reserve 19:00. Window tables are available at 19:45 and 20:30. Which would you prefer?",
    planMs: 710,
    composeMs: 1430,
    usage: [4110, 310],
    model: "atlas-core",
  },
  {
    id: "tr_3ac9",
    time: "14:13:44",
    name: "Build a day trip",
    prompt: "Plan a rainy afternoon around Finch Harbor, starting at noon.",
    lookup: {
      name: "venues.list",
      args: { area: "Finch Harbor", indoor: true },
      result: { aquarium: "12:00–18:00", glassworks: "14:30 tour" },
      duration: 2140,
    },
    context: {
      name: "transit.lines",
      args: { area: "Finch Harbor" },
      result: { line: "B3", to: "Glassworks", rideMin: 12 },
      duration: 1280,
    },
    answer: "Start at the aquarium at noon. Catch the B3 by 14:00 for the 14:30 glassworks tour.",
    planMs: 890,
    composeMs: 2120,
    usage: [8680, 685],
    model: "atlas-pro",
  },
  {
    id: "tr_08e5",
    time: "14:09:02",
    name: "Track airport shuttle",
    prompt: "When is the next shuttle from South Wharf to Elm Airport?",
    lookup: {
      name: "shuttle.live",
      args: { stop: "South Wharf" },
      result: { line: "A1", departure: "14:18" },
      duration: 590,
    },
    context: {
      name: "shuttle.routes",
      args: { destination: "Elm Airport" },
      result: { line: "A1", rideMin: 32 },
      duration: 360,
    },
    answer: "The A1 departs South Wharf at 14:18 and should reach Elm Airport at 14:50.",
    planMs: 370,
    composeMs: 710,
    usage: [2120, 230],
    model: "atlas-core",
  },
  {
    id: "tr_b761",
    time: "14:04:25",
    name: "Estimate trip budget",
    prompt: "What should I budget for two nights and three days of meals in Amber Vale?",
    lookup: {
      name: "hotel.rates",
      args: { district: "Amber Vale" },
      result: { medianNightUSD: 95 },
      duration: 1650,
    },
    context: {
      name: "food.prices",
      args: { district: "Amber Vale" },
      result: { dailyUSD: 36 },
      duration: 970,
    },
    answer: "Allow $298 for one person. Two nights cost about $190 and three days of meals add $108.",
    planMs: 650,
    composeMs: 1490,
    usage: [6540, 510],
    model: "atlas-core",
  },
  {
    id: "tr_298a",
    time: "14:01:32",
    name: "Locate luggage lockers",
    prompt: "Where can I leave a bag for three hours near Moon Pier?",
    lookup: {
      name: "storage.find",
      args: { near: "Moon Pier" },
      result: { site: "Gate C", hourUSD: 2 },
      duration: 720,
    },
    context: {
      name: "storage.hours",
      args: { area: "Moon Pier" },
      result: { gate: "C", open: "08:00–22:00" },
      duration: 310,
    },
    answer: "Gate C has lockers from 08:00 to 22:00. Three hours cost $6.",
    planMs: 410,
    composeMs: 930,
    usage: [2220, 240],
    model: "atlas-core",
  },
]

function usage(model: keyof typeof rates, inputTokens: number, outputTokens: number) {
  const [inputRate, outputRate] = rates[model]
  return {
    model,
    inputTokens,
    outputTokens,
    cost: (inputTokens * inputRate + outputTokens * outputRate) / 1e6,
  }
}
const free = { inputTokens: 0, outputTokens: 0, cost: 0 }
function tool(id: string, start: number, call: Call): Observation {
  return {
    ...free,
    id,
    parentId: "dispatch",
    kind: "Tool",
    name: call.name,
    start,
    duration: call.duration,
    input: JSON.stringify(call.args, null, 2),
    output: JSON.stringify(call.result, null, 2),
    error: call.error,
  }
}
function totalCost(items: readonly { cost: number }[]) {
  return items.reduce((n, item) => n + Math.round(item.cost * 1e6), 0) / 1e6
}

function gather({ lookup, context, planMs }: Request) {
  const first = 80 + planMs + 120
  const parallel = Math.max(lookup.duration, context.duration + 40)
  const verifyAt = first + parallel + 40
  const composeAt = verifyAt + 260 + 60
  const plan = "Consult " + lookup.name + " and " + context.name + " in parallel, then verify the results."
  const evidence = JSON.stringify([lookup.result, context.result], null, 2)
  const finding = lookup.error ?? "Both sources returned results. Use the verified details."
  const spans: Observation[] = [
    {
      ...free,
      id: "gather",
      parentId: "root",
      name: "Gather evidence",
      kind: "Span",
      start: first - 40,
      duration: verifyAt + 300 - (first - 40),
      input: plan,
      output: finding,
    },
    {
      ...free,
      id: "dispatch",
      parentId: "gather",
      name: "Parallel calls",
      kind: "Span",
      start: first - 20,
      duration: parallel + 40,
      input: plan,
      output: evidence,
    },
    tool("lookup", first, lookup),
    tool("context", first + 40, context),
    {
      ...free,
      id: "verify",
      parentId: "gather",
      name: "Verify results",
      kind: "Span",
      start: verifyAt,
      duration: 260,
      input: evidence,
      output: finding,
    },
  ]
  return { spans, composeAt, plan, evidence, finding }
}

function makeTrace(request: Request): Trace {
  const { id, name, time, prompt, answer, planMs, composeMs, model } = request
  const { spans: tools, composeAt, plan, evidence, finding } = gather(request)
  const duration = composeAt + composeMs + 60
  const spans: Observation[] = [
    { ...free, id: "root", name, kind: "Agent", start: 0, duration, input: prompt, output: answer },
    {
      ...usage("drift-mini", 1420, 170),
      id: "plan",
      parentId: "root",
      name: "Plan request",
      kind: "Model",
      start: 80,
      duration: planMs,
      input: prompt,
      output: plan,
    },
    ...tools,
    {
      ...usage(model, ...request.usage),
      id: "compose",
      parentId: "root",
      name: "Compose reply",
      kind: "Model",
      start: composeAt,
      duration: composeMs,
      input: [prompt, finding, evidence].join("\n\n"),
      output: answer,
    },
  ]
  return {
    id,
    name,
    time,
    spans,
    duration,
    cost: totalCost(spans),
    tokens: spans.reduce((n, s) => n + s.inputTokens + s.outputTokens, 0),
    status: spans.some((s) => s.error) ? "Error" : "Success",
  }
}

export const traces: Trace[] = requests.map(makeTrace)
export function summary(rows: readonly Trace[]) {
  const durations = rows.map((t) => t.duration).sort((a, b) => a - b)
  return {
    cost: totalCost(rows),
    tokens: rows.reduce((n, row) => n + row.tokens, 0),
    errors: rows.filter((t) => t.status === "Error").length,
    p95: durations[Math.ceil(rows.length * 0.95) - 1] ?? 0,
  }
}

function clean(text: string) {
  return text.trim().toLowerCase()
}
function matches(values: string[], rule: FilterRule) {
  const term = clean(rule.value)
  if (!term) return true
  const any = values.some((value) =>
    rule.operator === "contains" ? clean(value).includes(term) : clean(value) === term,
  )
  return rule.operator === "not-equals" ? !any : any
}
export function filterTraces(
  query: string,
  rules: readonly FilterRule[],
  ratings: Ratings,
  translated: readonly Trace[] = [],
): Trace[] {
  const term = clean(query)
  return traces.filter((t) => {
    const other = translated.find((row) => row.id === t.id)
    const rating = ratings[t.id] ?? "Unrated"
    const zh = copy["zh-CN"]
    const fields: Record<string, string[]> = {
      name: other ? [t.name, other.name] : [t.name],
      status: [t.status, zh[t.status]],
      rating: [rating, zh[rating]],
      model: t.spans.flatMap((s) => (s.model ? [s.model] : [])),
      tool: t.spans.filter((s) => s.kind === "Tool").map((s) => s.name),
    }
    const searchable = [
      t.id,
      ...Object.values(fields).flat(),
      ...[...t.spans, ...(other?.spans ?? [])].flatMap((s) => [s.name, s.input, s.output, s.error ?? ""]),
    ]
    return (
      searchable.some((text) => clean(text).includes(term)) &&
      rules.every((rule) => Object.hasOwn(fields, rule.field) && matches(fields[rule.field], rule))
    )
  })
}

export function flame(trace: Trace, error = copy.en.Error): FlameSpan[] {
  function branch(parentId?: string): FlameSpan[] {
    return trace.spans
      .filter((s) => s.parentId === parentId)
      .map((s) => ({
        id: s.id,
        label: s.error ? error + " · " + s.name : s.name,
        start: s.start,
        duration: s.duration,
        children: branch(s.id),
      }))
  }
  return branch()
}
