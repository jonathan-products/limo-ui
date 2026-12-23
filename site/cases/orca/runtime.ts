import { initialSample, type Sample } from "./Inspection"
import type { TraceSpan } from "@limo-ui/react"
import type { TerminalLine } from "./CommandTerminal"

export const tickets = {
  fare: {
    title: "Bike fares",
    prompt: "Add the bike fee to the total. Keep passenger fares unchanged and test both.",
    finding: "The receipt lists a bike, but the total skips its fee.",
    solution: "Added $4 once per booking. A rider with a bike now pays $22 instead of $18.",
    sample: "$18 + $4 → $22",
  },
  route: {
    title: "Port search",
    prompt:
      "Filter departures as I type a destination. Match ports regardless of case and cover it with a test.",
    finding: "The port list ignores the destination query.",
    solution: "Filtered departures by port name. Searching for “pine” now finds Pine Cove.",
    sample: "pine → Pine Cove",
  },
  boarding: {
    title: "Boarding time",
    prompt:
      "Show hours and minutes for boarding times over an hour. Check that short waits are still readable.",
    finding: "Long waits appear as a single count of minutes.",
    solution: "Split the remaining time into hours and minutes. A 65 minute wait now reads 1h 05m.",
    sample: "65 min → 1h 05m",
  },
}
export type Kind = keyof typeof tickets
export type Launch = { kind: Kind; remote: boolean; model: "Swift" | "Atlas"; fail: boolean }
type Context = {
  paired: boolean
  peer: number
  sample: Sample
  file: number
  view: "diff" | "preview"
  pane: "chat" | "terminal" | "trace"
  inspect: boolean
  command: string
  draft: string
  split: boolean
}
export type Task = Launch &
  Context & {
    id: number
    branch: string
    seconds: number
    phase: "Running" | "Paused" | "Complete" | "Failed"
    lines: TerminalLine[]
    turns: { question: string; answer: string }[]
    spans: TraceSpan[]
  }
export type State = { tasks: Task[]; selected: number; online: boolean }
export type Action =
  | ({ type: "launch" } & Launch)
  | { type: "network" | "tick" }
  | { type: "choose" | "run"; id: number }
  | { type: "patch"; id: number; change: Partial<Context> }
  | { type: "chat" | "terminal"; id: number; text: string }

export const stages = ["Read source", "Locate issue", "Write patch", "Run checks"]
export const commands = ["status", "files", "check", "help"]
export const host = (t: Task) => (t.remote ? "Cloud 01" : "Local Mac")
export const status = (t: Task, online: boolean) => (t.remote && !online ? "Offline" : t.phase)
export const cpu = (t: Task, online: boolean) =>
  status(t, online) === "Running" ? (t.model === "Atlas" ? 22 : 10) + ((t.seconds * 7 + t.id * 3) % 17) : 0
export const elapsed = (t: Task) => t.spans.length * 3 + (t.seconds % 3)
export const applied = (t: Task) => t.seconds >= 9
export const paths = (t: Task) => ["src/" + t.kind + ".ts", "tests/" + t.kind + ".test.ts"]
export const failure = "Test runner timed out. Retry checks with a fresh runner."
const result = (t: Task) =>
  t.phase === "Failed"
    ? failure
    : t.phase === "Complete"
      ? "Checks passed · " + tickets[t.kind].sample
      : "Checks pending · " + stages[Math.floor(t.seconds / 3)]
const transcript = (t: Task, ...lines: TerminalLine[]) => [...t.lines, ...lines].slice(-180)
function step(t: Task, index: number): TraceSpan {
  const name = stages[index]
  return {
    id: String(t.spans.length),
    name,
    startMs: t.spans.length * 3000,
    durationMs: 3000,
    status: index === 3 && t.fail ? "error" : "complete",
    details: [paths(t)[0], tickets[t.kind].finding, tickets[t.kind].solution, result(t)][index],
  }
}

function advance(t: Task): Task {
  const seconds = t.seconds + 1
  if (seconds % 3 !== 0) return { ...t, seconds }
  const index = seconds / 3 - 1
  const phase = seconds === 12 ? (t.fail ? "Failed" : "Complete") : "Running"
  const next: Task = { ...t, seconds, phase }
  const span = step(next, index)
  const line: TerminalLine = {
    text: span.name + " · " + span.details,
    tone: phase === "Failed" ? "error" : "success",
  }
  return { ...next, spans: [...t.spans, span], lines: transcript(t, line) }
}

function launch({ kind, remote, model, fail }: Launch, id: number): Task {
  const branch = "fix/" + kind + "-" + id
  return {
    kind,
    remote,
    model,
    fail,
    id,
    branch,
    seconds: 0,
    phase: "Running",
    sample: initialSample,
    paired: false,
    peer: id === 1 ? 2 : 1,
    file: 0,
    pane: "chat",
    view: "preview",
    inspect: false,
    draft: "",
    command: "",
    split: false,
    turns: [],
    spans: [],
    lines: [
      { text: "Created worktree · " + branch, tone: "muted" },
      { text: model + " started · " + tickets[kind].prompt },
    ],
  }
}
function seed(kind: Kind, id: number, seconds: number) {
  const task = launch({ kind, model: id === 2 ? "Swift" : "Atlas", remote: id === 2, fail: id === 3 }, id)
  return Array.from({ length: seconds }).reduce<Task>(advance, task)
}
export function boot(): State {
  return {
    tasks: [seed("fare", 1, 12), { ...seed("route", 2, 5), phase: "Paused" }, seed("boarding", 3, 12)],
    selected: 1,
    online: true,
  }
}

function control(t: Task): Task {
  if (t.phase === "Complete") {
    const next = launch({ ...t, fail: false }, t.id)
    return {
      ...next,
      peer: t.peer,
      paired: t.paired,
      turns: t.turns,
      lines: transcript(t, { text: "New run · " + t.branch, tone: "muted" }),
      draft: t.draft,
      command: t.command,
      pane: t.pane,
      view: t.view,
      inspect: t.inspect,
      split: t.split,
    }
  }
  const retry = t.phase === "Failed"
  const phase = t.phase === "Running" ? "Paused" : "Running"
  return {
    ...t,
    phase,
    seconds: retry ? 9 : t.seconds,
    fail: retry ? false : t.fail,
    lines: transcript(t, {
      text: retry ? "Retrying checks" : phase + " · " + elapsed(t) + "s",
      tone: "muted",
    }),
  }
}

function report(t: Task, command: string): TerminalLine {
  switch (command) {
    case "status":
      return { text: [t.branch, host(t), t.model, t.phase, elapsed(t) + "s"].join(" · ") }
    case "files":
      return { text: applied(t) ? paths(t).join(" · ") : "No changes yet · " + paths(t)[0] }
    case "check":
      return { text: result(t), tone: t.phase === "Failed" ? "error" : "muted" }
    case "help":
      return { text: "Local reports only · " + commands.join(", ") }
    default:
      return { text: "Unsupported command. Try help. Nothing was executed.", tone: "error" }
  }
}
function reply(t: Task, text: string) {
  if (text.length > 500) return "Keep your question under 500 characters."
  if (/file|change|patch|diff|改动|文件/i.test(text))
    return report(t, "files").text + (applied(t) ? " · " + tickets[t.kind].solution : "")
  if (/test|check|测试/i.test(text)) return result(t)
  if (/status|progress|进度/i.test(text)) return report(t, "status").text
  return "I can report on this worktree. Ask about changes, checks or progress."
}
function respond(t: Task, text: string): Task {
  const question = text.slice(0, 500)
  const answer = reply(t, text)
  return {
    ...t,
    turns: [...t.turns, { question, answer }].slice(-40),
    lines: transcript(t, { text: "You · " + question }, { text: t.model + " · " + answer }),
  }
}
function update(t: Task, action: Action, online: boolean): Task {
  if (action.type === "patch") return { ...t, ...action.change }
  if (status(t, online) === "Offline") return t
  switch (action.type) {
    case "tick":
      return t.phase === "Running" ? advance(t) : t
    case "run":
      return control(t)
    case "chat":
      return respond(t, action.text)
    case "terminal":
      return {
        ...t,
        lines: transcript(t, { text: action.text.slice(0, 200), tone: "command" }, report(t, action.text)),
      }
    default:
      return t
  }
}
export function reduce(s: State, action: Action): State {
  if (action.type === "network") return { ...s, online: !s.online }
  if (action.type === "launch") {
    if (action.remote && !s.online) return s
    const selected = s.tasks.length + 1
    return { ...s, selected, tasks: [...s.tasks, launch(action, selected)] }
  }
  if (action.type === "choose") return { ...s, selected: action.id }
  return {
    ...s,
    tasks: s.tasks.map((t) =>
      action.type === "tick" || ("id" in action && t.id === action.id) ? update(t, action, s.online) : t,
    ),
  }
}
export type Controller = { task: Task; online: boolean; send: (action: Action) => void }
