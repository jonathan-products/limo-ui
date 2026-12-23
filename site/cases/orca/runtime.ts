import { initialSample, type Sample } from "./Inspection"
import type { TraceSpan } from "@limo-ui/react"
import type { TerminalLine } from "./CommandTerminal"

import { runtimeCopy, type Locale, type RuntimeCopy } from "./runtimeCopy"

export { runtimeCopy, type Locale }
const en = runtimeCopy()
const zh = runtimeCopy("zh-CN")
export const { tickets, stages, failure } = en

// Capture both labels when the event occurs. A later retry or locale change
// must never recalculate an earlier check using the current task state.
type Line = TerminalLine & { zh: string }
type Turn = { question: string; answer: string; zh: string }
type Span = TraceSpan & { zh: { name: string; details: string } }
function line(format: (copy: RuntimeCopy) => string, tone?: TerminalLine["tone"]): Line {
  return { text: format(en), zh: format(zh), tone }
}

export function linesFor(t: Task, locale: Locale = "en"): TerminalLine[] {
  return t.lines.map(({ text, zh, tone }) => ({ text: locale === "en" ? text : zh, tone }))
}
export function turnsFor(t: Task, locale: Locale = "en") {
  return t.turns.map(({ question, answer, zh }) => ({ question, answer: locale === "en" ? answer : zh }))
}
export function spansFor(t: Task, locale: Locale = "en"): TraceSpan[] {
  return t.spans.map(({ zh, ...span }) => (locale === "en" ? span : { ...span, ...zh }))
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
    lines: Line[]
    turns: Turn[]
    spans: Span[]
  }
export type State = { tasks: Task[]; selected: number; online: boolean }
export type Action =
  | ({ type: "launch" } & Launch)
  | { type: "network" | "tick" }
  | { type: "choose" | "run"; id: number }
  | { type: "patch"; id: number; change: Partial<Context> }
  | { type: "chat" | "terminal"; id: number; text: string }

export const commands = ["status", "files", "check", "help"]
const runtimeName = (t: Task, copy: RuntimeCopy) => (t.remote ? "Cloud 01" : copy.local)
export const host = (t: Task, locale: Locale = "en") => runtimeName(t, runtimeCopy(locale))
export const status = (t: Task, online: boolean) => (t.remote && !online ? "Offline" : t.phase)
export const cpu = (t: Task, online: boolean) =>
  status(t, online) === "Running" ? (t.model === "Atlas" ? 22 : 10) + ((t.seconds * 7 + t.id * 3) % 17) : 0
export const elapsed = (t: Task) => t.spans.length * 3 + (t.seconds % 3)
export const applied = (t: Task) => t.seconds >= 9
export const paths = (t: Task) => ["src/" + t.kind + ".ts", "tests/" + t.kind + ".test.ts"]
const result = (t: Task, copy: RuntimeCopy) =>
  t.phase === "Failed"
    ? copy.failure
    : t.phase === "Complete"
      ? copy.passed + " · " + copy.tickets[t.kind].sample
      : copy.pending + " · " + copy.stages[Math.floor(t.seconds / 3)]
const transcript = (t: Task, ...lines: Line[]) => [...t.lines, ...lines].slice(-180)
function step(t: Task, index: number): Span {
  function describe(copy: RuntimeCopy) {
    const ticket = copy.tickets[t.kind]
    return {
      name: copy.stages[index],
      details: [paths(t)[0], ticket.finding, ticket.solution, result(t, copy)][index],
    }
  }
  return {
    id: String(t.spans.length),
    ...describe(en),
    zh: describe(zh),
    startMs: t.spans.length * 3000,
    durationMs: 3000,
    status: index === 3 && t.fail ? "error" : "complete",
  }
}

function advance(t: Task): Task {
  const seconds = t.seconds + 1
  if (seconds % 3 !== 0) return { ...t, seconds }
  const index = seconds / 3 - 1
  const phase = seconds === 12 ? (t.fail ? "Failed" : "Complete") : "Running"
  const next: Task = { ...t, seconds, phase }
  const span = step(next, index)
  const line: Line = {
    zh: span.zh.name + " · " + span.zh.details,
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
      line((copy) => copy.created + " · " + branch, "muted"),
      line((copy) => model + copy.started + " · " + copy.tickets[kind].prompt),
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
      lines: transcript(
        t,
        line((copy) => copy.newRun + " · " + t.branch, "muted"),
      ),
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
    lines: transcript(
      t,
      line(
        (copy) => (retry ? copy.retrying : copy.phase[phase] + " · " + elapsed(t) + copy.seconds),
        "muted",
      ),
    ),
  }
}

function report(t: Task, command: string): Line {
  switch (command) {
    case "status":
      return line((copy) =>
        [t.branch, runtimeName(t, copy), t.model, copy.phase[t.phase], elapsed(t) + copy.seconds].join(
          " · ",
        ),
      )
    case "files":
      return line((copy) => (applied(t) ? paths(t).join(" · ") : copy.empty + " · " + paths(t)[0]))
    case "check":
      return line((copy) => result(t, copy), t.phase === "Failed" ? "error" : "muted")
    case "help":
      return line((copy) => copy.help + " · " + commands.join(", "))
    default:
      return line((copy) => copy.unsupported, "error")
  }
}
function reply(t: Task, text: string): Line {
  if (text.length > 500) return line((copy) => copy.tooLong)
  if (/file|change|patch|diff|改动|文件|修改|变化|补丁|差异/i.test(text)) {
    if (!applied(t)) return report(t, "files")
    return line((copy) => paths(t).join(" · ") + " · " + copy.tickets[t.kind].solution)
  }
  if (/test|check|测试|检查/i.test(text)) return report(t, "check")
  if (/status|progress|进度|状态/i.test(text)) return report(t, "status")
  return line((copy) => copy.guidance)
}
function respond(t: Task, text: string): Task {
  const question = text.slice(0, 500)
  const answer = reply(t, text)
  return {
    ...t,
    turns: [...t.turns, { question, answer: answer.text, zh: answer.zh }].slice(-40),
    lines: transcript(
      t,
      line((copy) => copy.user + " · " + question),
      { text: t.model + " · " + answer.text, zh: t.model + " · " + answer.zh },
    ),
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
        lines: transcript(
          t,
          line(() => action.text.slice(0, 200), "command"),
          report(t, action.text),
        ),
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
export type Controller = { task: Task; online: boolean; locale: Locale; send: (action: Action) => void }
