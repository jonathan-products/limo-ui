import {
  apply,
  checks,
  initial,
  reference,
  suggest,
  target,
  type Docs,
  type FileId,
  type Patch,
  type Ref,
} from "./model"

export type Intent = "ask" | "weekend" | "tests" | "month"
type Decision = "accepted" | "rejected" | "pending"
type Review = { base: Docs; patches: Patch[]; decisions: Record<string, Decision> }
export type Notice =
  | "stale"
  | "scope"
  | "missing"
  | "unknown"
  | "stopped"
  | "unsupported"
  | "reselect"
  | "pick"
  | "over"
  | "restored"
  | "pending"
export type Request = {
  origin: "chat" | "inline" | "quick"
  intent: Intent
  docs: Docs
  refs: Ref[]
  selection?: Ref
  prompt?: string
}
export type Turn = Request & {
  answer: "why" | "fixed" | "boundary" | "ready" | "verified" | "unrecognized"
  count: number
}
export type Session = { docs: Docs; refs: Ref[]; history: Turn[]; review?: Review; notice: Notice | null }
export const ids: FileId[] = ["estimate", "calendar", "tests"]
export const limit = 2400
export const used = (refs: Ref[]) => refs.reduce((n, r) => n + r.text.length, 0)
export function boot(): Session {
  const refs = [target(initial), reference(initial, "calendar")]
  const question: Turn = { origin: "chat", intent: "ask", refs, docs: initial, answer: "why", count: 0 }
  return { docs: initial, refs, history: [question], notice: null }
}

export function attach(refs: Ref[], ref: Ref) {
  return [...refs.filter((x) => x.file !== ref.file), ref]
}
export function plan(
  s: Session,
  intent: Intent,
  selection?: Ref,
  prompt?: string,
  origin: Request["origin"] = "quick",
): Request {
  const scope =
    selection ??
    (intent === "ask"
      ? undefined
      : intent === "weekend"
        ? target(s.docs)
        : reference(s.docs, intent === "month" ? "calendar" : "tests"))
  return {
    origin,
    docs: s.docs,
    intent,
    refs: origin === "chat" || !scope ? s.refs : [scope],
    selection: scope,
    prompt,
  }
}
function diagnosis(docs: Docs): Turn["answer"] {
  const rows = checks(docs)
  if (rows.some((x) => x.actual === "—")) return "unrecognized"
  if (rows[0].actual !== rows[0].expected) return "why"
  if (rows.length === 1) return "fixed"
  return rows.some((x) => x.actual !== x.expected) ? "boundary" : "verified"
}
export function finish(s: Session, r: Request): Session {
  if (r.docs !== s.docs || r.refs.some((x) => x.source !== s.docs[x.file])) return { ...s, notice: "stale" }
  if (used(r.refs) > limit) return { ...s, notice: "over" }
  if (r.intent === "ask") {
    if (
      !r.refs.some(
        (x) => x.file === "estimate" && target(s.docs).text && x.text.includes(target(s.docs).text),
      ) ||
      !r.refs.some((x) => x.file === "calendar" && x.text.trim() && x.text === s.docs.calendar)
    )
      return { ...s, notice: "missing" }
    const turn: Turn = { ...r, answer: diagnosis(s.docs), count: 0 }
    return { ...s, history: [...s.history, turn], notice: null }
  }
  const patches = suggest(s.docs, r.intent, r.selection)
  if (!patches.length) return { ...s, notice: "scope" }
  const turn: Turn = { ...r, answer: "ready", count: patches.length }
  return {
    ...s,
    review: { base: s.docs, patches, decisions: {} },
    history: [...s.history, turn],
    notice: null,
  }
}

export function manual(s: Session, file: FileId, text: string): Session {
  if (s.docs[file] === text) return s
  return {
    ...s,
    docs: { ...s.docs, [file]: text },
    review: undefined,
    notice: s.review ? "stale" : s.notice,
  }
}
export function pending(s: Session) {
  return (
    s.review?.patches.filter((p) => !s.review?.decisions[p.id] || s.review.decisions[p.id] === "pending")
      .length ?? 0
  )
}
export function decide(s: Session, id: string, decision: Decision): Session {
  const review = s.review
  const patch = review?.patches.find((p) => p.title === id)
  if (!review || !patch) return s
  const decisions = { ...review.decisions, [patch.id]: decision }
  const docs = review.patches
    .filter((p) => decisions[p.id] === "accepted")
    .sort((a, b) => b.start - a.start)
    .reduce(apply, review.base)
  return { ...s, docs, review: { ...review, decisions }, notice: null }
}
// A partial reference can move with its unchanged text, but must never expand.
export function relocate(docs: Docs, r: Ref): Ref | null {
  const source = docs[r.file]
  if (source === r.source) return r
  if (r.start === 0 && r.end === r.source.length) return reference(docs, r.file)
  if (r.file === "estimate" && r.text === target({ ...docs, estimate: r.source }).text) {
    const next = target(docs)
    return next.text ? next : null
  }
  const pos = source.indexOf(r.text)
  if (!r.text || pos < 0 || source.lastIndexOf(r.text) !== pos) return null
  return reference(docs, r.file, pos, pos + r.text.length)
}
export function interpret(prompt: string): Intent | null {
  const text = prompt.replace(/@(tests|calendar|estimate)\b/g, "")

  if (/test|boundary|coverage|用例|测试|边界/i.test(text)) return "tests"
  if (/month|跨月|月份/i.test(text)) return "month"
  if (/weekend|business|working|delivery|friday|周末|双休|工作日|周五|配送/i.test(text)) return "weekend"
  return null
}
