export const allTools = ["read", "search", "edit", "test"] as const
export type Tool = (typeof allTools)[number]
export type Model = "Atlas" | "Swift" | "Nova"
export type Revision = "base" | "Atlas" | "Swift"
type Stage = "read" | "search" | "ask" | "test"
type Result = "planned" | "passed" | "failed" | "denied" | "canceled"
type Prompt = string | { key: "question" | "patch" | "fast" | "check" }
type Request = {
  unchanged?: boolean
  prompt: Prompt
  model: Exclude<Model, "Nova">
  mode: "plan" | "build"
  id: string
}
export type Run = Request & { phase: Stage; paused?: boolean; blocked?: Tool }
export type Turn = Request & { phase: Result; file: Revision; stoppedAt?: Stage }
export interface Session {
  id: string
  parent?: string
  origin?: number
  title?: "stable" | "alternative" | "audit" | "sandbox"
  tools: readonly Tool[]
  model: Model
  mode: Request["mode"]
  draft: Prompt
  turns: Turn[]
  future: { turn: Turn; draft: Prompt; mode: Request["mode"]; model: Model }[]
  active?: Run
  serial: number
}
export const file = "src/rank.ts"
export const code: Record<Revision, string> = {
  base: "export function rank(rows: Item[]) {\n  return rows.sort((a, b) =>\n    b.score - a.score\n  )\n}",
  Swift:
    "export function rank(rows: Item[]) {\n  return [...rows].sort((a, b) =>\n    b.score - a.score\n  )\n}",
  Atlas:
    "export function rank(rows: Item[]) {\n  return [...rows].sort((a, b) =>\n    b.score - a.score ||\n    a.sku.localeCompare(b.sku)\n  )\n}",
}
export const products = [
  { sku: "PX-07", score: 98 },
  { sku: "PX-02", score: 98 },
  { sku: "PX-11", score: 91 },
]
export function rank(file: Revision, input = products) {
  return [...input].sort((a, b) => b.score - a.score || (file === "Atlas" ? a.sku.localeCompare(b.sku) : 0))
}
export function checkRanking(file: Revision) {
  const input = [...products]
  const sorted = rank(file, input)
  const reverse = rank(file, [...input].reverse())
  return {
    copied: sorted !== input && input.every((p, i) => p === products[i]),
    stable: sorted.every((p, i) => p.sku === reverse[i].sku),
  }
}
export function revision(s: Session): Revision {
  return s.active?.phase === "test" ? s.active.model : (s.turns.at(-1)?.file ?? "base")
}
export function fresh(id: string): Session {
  return { id, tools: allTools, mode: "plan", model: "Atlas", draft: "", turns: [], future: [], serial: 0 }
}
export function fork(s: Session, count: number, id: string): Session {
  return {
    ...fresh(id),
    mode: "build",
    model: s.model,
    tools: s.tools,
    parent: s.id,
    origin: count,
    turns: s.turns.slice(0, count),
  }
}
export function create(): Session[] {
  const plan: Turn = {
    id: "1.1",
    prompt: { key: "question" },
    model: "Atlas",
    mode: "plan",
    phase: "planned",
    file: "base",
  }
  const build: Turn = {
    ...plan,
    id: "1.2",
    prompt: { key: "patch" },
    mode: "build",
    phase: "passed",
    file: "Atlas",
  }
  const root: Session = { ...fresh("1"), title: "stable", mode: "build", turns: [plan, build], serial: 2 }
  const fast: Turn = {
    ...build,
    id: "2.1",
    model: "Swift",
    prompt: { key: "fast" },
    phase: "failed",
    file: "Swift",
  }
  return [
    root,
    { ...fork(root, 1, "2"), title: "alternative", model: "Swift", serial: 1, turns: [plan, fast] },
    {
      ...fresh("3"),
      title: "audit",
      serial: 1,
      active: {
        mode: "plan",
        model: "Atlas",
        id: "3.1",
        phase: "search",
        paused: true,
        prompt: { key: "check" },
      },
    },
    { ...fresh("4"), title: "sandbox", model: "Nova", draft: { key: "patch" }, mode: "build" },
  ]
}
export type Action =
  | { type: "draft"; value: Prompt }
  | { type: "model"; value: Model }
  | { type: "mode"; value: Session["mode"] }
  | { type: "tools"; value: Tool[] }
  | { type: "send" | "fix" | "pause" | "resume" | "enable" | "cancel" | "undo" | "redo" }
  | { type: "tick" | "approve" | "reject"; id?: string }
function move(s: Session, run: Run): Session {
  const tool = run.phase === "ask" ? "edit" : run.phase
  return { ...s, active: { ...run, blocked: s.tools.includes(tool) ? undefined : tool } }
}
function start(s: Session, fix: boolean): Session {
  const model = fix ? "Atlas" : s.model
  const prompt: Prompt = fix ? { key: "patch" } : s.draft
  if (model === "Nova" || (typeof prompt === "string" && !prompt.trim())) return s
  const serial = s.serial + 1
  const mode = fix ? "build" : s.mode
  return move(
    { ...s, serial, model, mode, future: [], draft: fix ? s.draft : "" },
    { id: s.id + "." + serial, model, mode, prompt, phase: "read" },
  )
}
function finish(s: Session, run: Run, phase: Result): Session {
  const turn: Turn = {
    ...run,
    phase,
    file: revision(s),
    stoppedAt: phase === "canceled" ? run.phase : undefined,
  }
  return { ...s, active: undefined, turns: [...s.turns, turn] }
}
function advance(s: Session, run: Run, action: Action): Session {
  if ("id" in action && action.id !== run.id) return s
  if (action.type === "cancel") return finish(s, run, "canceled")
  if (run.blocked)
    return action.type === "enable" ? move({ ...s, tools: [...s.tools, run.blocked] }, run) : s
  if (run.phase === "ask") {
    if (action.type === "reject") return finish(s, run, "denied")
    return action.type === "approve" ? move(s, { ...run, phase: "test" }) : s
  }
  if (action.type === "pause" || action.type === "resume")
    return { ...s, active: { ...run, paused: action.type === "pause" } }
  if (action.type !== "tick" || run.paused) return s
  if (run.phase === "read") return move(s, { ...run, phase: "search" })
  if (run.phase === "search") {
    if (run.mode === "plan") return finish(s, run, "planned")
    if (run.model === revision(s)) return move(s, { ...run, phase: "test", unchanged: true })
    return move(s, { ...run, phase: "ask" })
  }
  return finish(s, run, checkRanking(run.model).stable ? "passed" : "failed")
}
export function change(s: Session, action: Action): Session {
  if (action.type === "draft")
    return { ...s, draft: typeof action.value === "string" ? action.value.slice(0, 1200) : action.value }
  if (s.active) return advance(s, s.active, action)
  const last = s.turns.at(-1)
  const redo = s.future[0]
  switch (action.type) {
    case "mode":
      return { ...s, mode: action.value }
    case "model":
      return { ...s, model: action.value }
    case "tools":
      return { ...s, tools: action.value }
    case "send":
      return start(s, false)
    case "fix":
      return last?.phase === "failed" ? start(s, true) : s
    case "undo":
      return last
        ? {
            ...s,
            turns: s.turns.slice(0, -1),
            draft: last.prompt,
            mode: last.mode,
            model: last.model,
            future: [{ turn: last, draft: s.draft, mode: s.mode, model: s.model }, ...s.future],
          }
        : s
    case "redo":
      return redo
        ? {
            ...s,
            turns: [...s.turns, redo.turn],
            draft: redo.draft,
            mode: redo.mode,
            model: redo.model,
            future: s.future.slice(1),
          }
        : s
    default:
      return s
  }
}
