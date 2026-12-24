import type { RichTextRun } from "@limo-ui/react"
import type { Words } from "./words"

export const people = ["Nora Lin", "Ivo Reed", "Jo Tan"]
function line(time: string, speaker: number, speech: keyof Words, brief: keyof Words, task = false) {
  return { time, speaker, speech, brief, task }
}
export const meetings = {
  pier: [
    line("00:08", 0, "a", "A"),
    line("00:32", 2, "b", "B"),
    line("00:54", 1, "c", "C"),
    line("01:16", 0, "d", "D", true),
    line("01:47", 1, "e", "E", true),
    line("02:14", 2, "f", "F"),
    line("02:43", 2, "g", "G", true),
    line("03:07", 0, "h", "H"),
    line("03:42", 1, "i", "I", true),
  ],
  night: [line("00:08", 0, "j", "J"), line("00:42", 1, "k", "K", true), line("01:13", 2, "l", "L")],
  audio: [line("00:04", 1, "m", "M"), line("00:31", 0, "n", "N"), line("01:05", 2, "o", "O", true)],
}
export type Id = keyof typeof meetings
export const agenda: Id[] = ["pier", "night", "audio"]
export const times = { pier: "timePier", night: "timeNight", audio: "timeAudio" } as const
type Corrections = Partial<Record<number, string>>
type Task = { owner: number; text: string }
type Snapshot = { count: number; corrections: Corrections; note?: readonly RichTextRun[] }
export type Session = Snapshot & {
  id: Id
  mode: "paused" | "playing" | "offline" | "ended"
  report: Snapshot
  tasks: Partial<Record<number, Partial<Task>>>
  done: number[]
}
export type Event =
  | { type: "play" | "pause" | "next" | "tick" | "disconnect" | "recover" | "generate" }
  | { type: "note"; runs: readonly RichTextRun[] }
  | { type: "correct"; index: number; text: string }
  | { type: "undo" | "toggle" | "reset"; index: number }
  | ({ type: "task"; index: number; assignmentOnly?: boolean } & Task)
export type Dispatch = (event: Event) => void
export function initial(id: Id): Session {
  const count = id === "night" ? 0 : id === "pier" ? 5 : meetings[id].length
  const source = { count, corrections: {} }
  return { ...source, id, mode: id === "audio" ? "ended" : "paused", report: source, tasks: {}, done: [] }
}
export function quote(s: Session, index: number, w: Words) {
  return s.corrections[index] ?? w[meetings[s.id][index].speech]
}
export function notes(id: Id, s: Snapshot, w: Words) {
  const text = w[`${id}Note`]
  return s.note ?? (text ? [{ text }] : [])
}
export function stale(s: Session) {
  return (
    s.count !== s.report.count ||
    s.note !== s.report.note ||
    meetings[s.id].some((_, index) => s.corrections[index] !== s.report.corrections[index])
  )
}
export function summary(s: Session, w: Words) {
  return meetings[s.id].slice(0, s.report.count).map((line, index) => {
    const custom = s.tasks[index]
    const changed = s.report.corrections[index]
    return {
      ...line,
      index,
      manual: !!custom,
      owner: custom?.owner ?? line.speaker,
      done: s.done.includes(index),
      text: custom?.text ?? changed ?? w[line.brief],
      outdated: changed !== s.corrections[index],
    }
  })
}
export type Item = ReturnType<typeof summary>[number]
function playback(s: Session, type: string): Session {
  if (s.mode === "ended") return s
  if (s.mode === "offline") return type === "recover" ? { ...s, mode: "playing" } : s
  if (type === "disconnect") return { ...s, mode: "offline" }
  if (type === "pause") return { ...s, mode: "paused" }
  if (type === "play") return { ...s, mode: "playing" }
  if (type === "next" || (type === "tick" && s.mode === "playing")) {
    const count = s.count + 1
    return { ...s, count, mode: count === meetings[s.id].length ? "ended" : s.mode }
  }
  return s
}
export function update(s: Session, event: Event): Session {
  if (event.type === "note") return { ...s, note: event.runs }
  if (event.type === "generate")
    return s.count ? { ...s, report: { count: s.count, corrections: s.corrections, note: s.note } } : s
  if (!("index" in event)) return playback(s, event.type)
  const { index } = event
  const row = meetings[s.id][index]
  if (!row || index >= s.count) return s
  if ("text" in event && (!event.text.trim() || event.text.length > 500)) return s
  if (event.type === "correct" || event.type === "undo") {
    return {
      ...s,
      corrections: { ...s.corrections, [index]: event.type === "correct" ? event.text.trim() : undefined },
    }
  }
  if (!row.task || index >= s.report.count) return s
  if (event.type === "toggle")
    return { ...s, done: s.done.includes(index) ? s.done.filter((i) => i !== index) : [...s.done, index] }
  if (event.type === "task") {
    if (!people[event.owner]) return s
    return {
      ...s,
      tasks: {
        ...s.tasks,
        [index]: {
          owner: event.owner,
          text: event.assignmentOnly ? s.tasks[index]?.text : event.text.trim(),
        },
      },
    }
  }
  return { ...s, tasks: { ...s.tasks, [index]: undefined } }
}
