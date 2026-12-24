export const team = [
  {
    name: "Mica",
    role: "Interface",
    host: "studio-01",
    task: "Map interaction states",
    check: "Check keyboard and touch paths",
  },
  {
    name: "Rook",
    role: "Platform",
    host: "build-02",
    task: "Trace the data contract",
    check: "Replay with a duplicate request",
  },
  {
    name: "Echo",
    role: "Quality",
    host: "lab-03",
    task: "Prepare the test matrix",
    check: "Repeat with a cold session",
  },
] as const
export const projects = ["Checkout", "Storefront", "Insights"]
export const lanes = ["Unassigned", ...team.map((a) => a.name)]
export const stages = ["Read issue context", "Draft acceptance plan", "Check deliverable"]
export const limit = 30
type Agent = (typeof team)[number]["name"]
type Status =
  | "Running"
  | "Queued"
  | "Paused"
  | "Failed"
  | "Review"
  | "Rejected"
  | "Approved"
  | "Handed off"
  | "Withdrawn"
export interface Issue {
  id: number
  title: string
  project: string
  check: string
}
export interface Run {
  id: number
  issue: number
  agent: Agent
  state: Status
  ticks: number
  parent?: number
  released?: "Handed off" | "Withdrawn"
  before: string
  output?: string
  revision: number
}
export interface Desk {
  issues: Issue[]
  runs: Run[]
  offline: string[]
}
export type Action =
  | { type: "tick" }
  | { type: "power"; agent: string }
  | { type: "move"; id: number; to: string }
  | { type: "new"; title: string; project: string; to: string }
  | { type: "pause" | "resume" | "retry" | "advance" | "approve" | "reject"; run: number }

const issues: Issue[] = [
  [
    214,
    "Restore the cart after a failed payment",
    0,
    "Keep quantities and coupon when the payment sheet closes.",
  ],
  [
    213,
    "Add a low-stock alert to product tiles",
    1,
    "Show the last three units without blocking selection.",
  ],
  [212, "Polish the express checkout sheet", 0, "Keep the pay button visible above the keyboard."],
  [211, "Deduplicate order events on reconnect", 2, "Count an order once across two replayed sessions."],
  [210, "Preserve filters on collection pages", 1, "Return to the same size and color on Back."],
  [209, "Test guest checkout on a slow network", 0, "Keep the receipt reachable after a network retry."],
  [208, "Add a refund summary to receipts", 0, "Show the amount and original payment method."],
  [207, "Rebuild the weekly conversion report", 2, "Verify that a zero-visit day has no conversion rate."],
  [206, "Compare mobile payment methods", 2, "Group wallet payments separately from cards."],
  [205, "Validate regional price rounding", 1, "Check the last cent on a discounted bundle."],
  [204, "Label the gift message field", 0, "Announce the remaining characters on focus."],
  [203, "Track empty product searches", 2, "Exclude whitespace-only queries from totals."],
].map(([id, title, p, check]) => ({
  id: Number(id),
  title: String(title),
  project: projects[Number(p)],
  check: String(check),
}))

export function current(desk: Desk, id: number) {
  const run = desk.runs
    .slice()
    .reverse()
    .find((r) => r.issue === id)
  return (run?.released ?? run?.state) === "Withdrawn" ? undefined : run
}
export const owner = (desk: Desk, id: number) => current(desk, id)?.agent ?? lanes[0]
export const profile = (agent: string) => team.find((a) => a.name === agent)!
export const keyOf = (id: number) => "TD-" + id

function deliver(issue: Issue, run: Run) {
  const agent = profile(run.agent)
  return [
    issue.title,
    issue.check,
    agent.task,
    agent.check,
    ...(run.revision > 1
      ? [
          "Revision " + run.revision + " · Recovery pass",
          "Interrupt, resume and verify",
          "Compare with a fresh session",
        ]
      : []),
  ].join("\n")
}

function launch(desk: Desk, issue: Issue, agent: Agent, state: Status = "Queued", ticks = 0) {
  const parent = current(desk, issue.id)
  const prior = desk.runs
    .slice()
    .reverse()
    .find((r) => r.issue === issue.id && r.output)
  const run: Run = {
    id: desk.runs.length + 1,
    issue: issue.id,
    agent,
    state,
    ticks,
    parent: parent?.id,
    before: prior?.output ?? issue.title,
    revision: (prior?.revision ?? 0) + 1,
  }
  const output = ticks === limit ? deliver(issue, run) : undefined
  return { ...desk, runs: [...desk.runs, { ...run, output }] }
}

const seed: [number, Agent, Status, number][] = [
  [204, "Mica", "Approved", 30],
  [203, "Rook", "Approved", 30],
  [211, "Mica", "Handed off", 12],
  [208, "Mica", "Review", 30],
  [207, "Rook", "Failed", 20],
  [205, "Echo", "Review", 30],
  [212, "Mica", "Running", 4],
  [211, "Rook", "Running", 12],
  [209, "Echo", "Queued", 0],
  [210, "Mica", "Paused", 11],
  [206, "Rook", "Queued", 0],
]
export const initial = seed.reduce<Desk>(
  (d, [id, a, s, t]) =>
    launch(
      d,
      issues.find((i) => i.id === id)!,
      a,
      s,
      t,
    ),
  { issues, runs: [], offline: ["Echo"] },
)

// A running job keeps its slot. Released slots take the oldest eligible run.
function schedule(desk: Desk) {
  const running = desk.runs.filter((r) => r.state === "Running" && !desk.offline.includes(r.agent))
  const free = team.filter(
    (a) => !desk.offline.includes(a.name) && !running.some((r) => r.agent === a.name),
  )
  const next = free.map((a) => desk.runs.find((r) => r.agent === a.name && r.state === "Queued"))
  return {
    ...desk,
    runs: desk.runs.map((r): Run => {
      if (next.includes(r)) return { ...r, state: "Running" }
      if (r.state === "Running" && desk.offline.includes(r.agent)) return { ...r, state: "Queued" }
      return r
    }),
  }
}

function update(desk: Desk, run: Run, state: Status) {
  return { ...desk, runs: desk.runs.map((r) => (r === run ? { ...r, state } : r)) }
}

function progress(desk: Desk, run?: Run) {
  return schedule({
    ...desk,
    runs: desk.runs.map((r): Run => {
      if (r.state !== "Running" || (run && r !== run)) return r
      const ticks = run ? Math.ceil((r.ticks + 1) / 10) * 10 : r.ticks + 1
      if (ticks < limit) return { ...r, ticks }
      const issue = desk.issues.find((i) => i.id === r.issue)!
      return { ...r, ticks, state: "Review", output: deliver(issue, r) }
    }),
  })
}

function assign(desk: Desk, issue: Issue, to: string) {
  const old = current(desk, issue.id)
  if (!lanes.includes(to) || to === owner(desk, issue.id) || old?.state === "Approved") return desk
  const agent = profile(to)
  const released = agent ? "Handed off" : "Withdrawn"
  const closed = old
    ? {
        ...desk,
        runs: desk.runs.map((r): Run =>
          r !== old
            ? r
            : {
                ...r,
                released,
                state: r.state === "Failed" ? r.state : released,
              },
        ),
      }
    : desk
  return schedule(agent ? launch(closed, issue, agent.name) : closed)
}

export function reduce(desk: Desk, action: Action): Desk {
  switch (action.type) {
    case "tick":
      return progress(desk)
    case "power": {
      const { agent } = action
      if (!profile(agent)) return desk
      return schedule({
        ...desk,
        offline: desk.offline.includes(agent)
          ? desk.offline.filter((a) => a !== agent)
          : [...desk.offline, agent],
      })
    }
    case "new": {
      const { project, to } = action,
        title = action.title.trim()
      if (!title || title.length > 120 || !projects.includes(project) || !lanes.includes(to)) return desk
      const issue = {
        id: desk.issues[0].id + 1,
        title,
        project,
        check: "Verify the requested change in " + project + ".",
      }
      return assign({ ...desk, issues: [issue, ...desk.issues] }, issue, to)
    }
    case "move": {
      const issue = desk.issues.find((i) => i.id === action.id)
      return issue ? assign(desk, issue, action.to) : desk
    }
  }
  const run = desk.runs.find((r) => r.id === action.run)
  if (!run || run !== current(desk, run.issue)) return desk
  if (action.type === "advance" && run.state === "Running") return progress(desk, run)
  if (action.type === "pause" && run.state === "Running") return schedule(update(desk, run, "Paused"))
  if (action.type === "resume" && run.state === "Paused") return schedule(update(desk, run, "Queued"))
  if (action.type === "approve" && run.state === "Review") return update(desk, run, "Approved")
  if (
    (action.type === "reject" && run.state === "Review") ||
    (action.type === "retry" && run.state === "Failed")
  ) {
    const closed = action.type === "reject" ? update(desk, run, "Rejected") : desk
    return schedule(
      launch(
        closed,
        desk.issues.find((i) => i.id === run.issue)!,
        run.agent,
      ),
    )
  }
  return desk
}
