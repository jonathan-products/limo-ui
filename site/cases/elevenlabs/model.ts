import type { TrimRange } from "@limo-ui/react"
import { copy, lines, scenes, type Copy } from "./copy"
import { renderPCM, rate, sounds, slice, type Settings } from "./synth"
export type Take = { id: number; settings: Settings; pcm: Int16Array; cut?: TrimRange }
export type Cue = {
  id: number
  draft: Settings
  takes: Take[]
  current: number
  preview: number
  input?: string
  run: number
  step: number
  phase: "idle" | "running" | "canceled" | "failed" | "ready" | "restored" | "trimmed"
}
export type Action =
  | { type: "edit"; patch: Partial<Settings> }
  | { type: "listen"; id: number }
  | { type: "step"; run: number }
  | { type: "trim"; range: TrimRange }
  | { type: "start"; input?: string }
  | { type: "restore" | "reset" | "cancel" | "fail" }
export const active = (cue: Cue) => cue.takes.find((t) => t.id === cue.current)
export const shown = (cue: Cue) => cue.takes.find((t) => t.id === cue.preview)
export const name = (id: number, t: Copy) => t[scenes[id - 1]] ?? t.clip + " " + id
export const script = (id: number, settings: Settings, t: Copy) =>
  settings.fixture ? t[lines[id - 1]] : settings.text
export const seconds = (take: Take) => take.pcm.length / rate
export function issue(s: Settings) {
  if (!s.text.trim()) return "empty"
  if (s.text.length > 240) return "long"
  if (!sounds.includes(s.sound) || !(s.speed >= 70 && s.speed <= 140 && s.color >= 0 && s.color <= 100))
    return "invalid"
}
export function dirty(c: Cue) {
  const saved = active(c)?.settings
  return (
    !saved ||
    saved.text !== c.draft.text ||
    saved.speed !== c.draft.speed ||
    saved.sound !== c.draft.sound ||
    saved.color !== c.draft.color ||
    !!saved.fixture !== !!c.draft.fixture
  )
}
export function create(id: number): Cue {
  return {
    id,
    draft: { text: "", sound: "reed", color: 48, speed: 100 },
    takes: [],
    current: 0,
    preview: 0,
    phase: "idle",
    step: 0,
    run: 0,
  }
}
function save(c: Cue, pcm: Int16Array, cut?: TrimRange): Cue {
  const id = c.takes.length + 1
  return {
    ...c,
    current: id,
    preview: id,
    phase: cut ? "trimmed" : "ready",
    step: 0,
    takes: [{ id, pcm, settings: c.draft, cut }, ...c.takes],
  }
}
export function initial(): Cue[] {
  return lines.map((key, i) => {
    const draft: Settings = {
      text: copy.en[key],
      fixture: true,
      sound: sounds[i],
      color: [62, 80, 35][i],
      speed: [100, 115, 85][i],
    }
    const first = { ...draft, sound: "felt" as const, color: 26, speed: 80 }
    const base = create(i + 1)
    const cue = i === 0 ? save({ ...base, draft: first }, renderPCM(first)) : base
    return { ...save({ ...cue, draft }, renderPCM(draft)), phase: "idle" as const }
  })
}
export function move(list: Cue[], id: number, delta: -1 | 1) {
  const index = list.findIndex((c) => c.id === id)
  const target = index + delta
  if (index === -1 || !list[target]) return list
  return list.map((c, i) => (i === index ? list[target] : i === target ? list[index] : c))
}
function running(c: Cue, a: Action): Cue {
  if (a.type === "fail" || a.type === "cancel")
    return { ...c, input: undefined, phase: a.type === "fail" ? "failed" : "canceled", step: 0 }
  if (a.type !== "step" || a.run !== c.run) return c
  if (c.step < 4) return { ...c, step: c.step + 1 }
  const draft = c.input === undefined ? c.draft : { ...c.draft, text: c.input, fixture: false }
  return save({ ...c, draft, input: undefined }, renderPCM(draft))
}
export function validCut(range: TrimRange, duration: number) {
  return range.start >= 0 && range.end <= duration && range.end - range.start >= 0.25
}
export function change(c: Cue, a: Action): Cue {
  if (c.phase === "running") return running(c, a)
  const selected = shown(c)
  if (a.type === "edit")
    return { ...c, draft: { ...c.draft, ...a.patch }, preview: c.current, phase: "idle" }
  if (a.type === "reset")
    return { ...c, draft: active(c)?.settings ?? create(c.id).draft, preview: c.current, phase: "idle" }
  if (a.type === "start" && !issue(c.draft) && !issue({ ...c.draft, text: a.input ?? c.draft.text }))
    return { ...c, input: a.input, phase: "running", step: 1, run: c.run + 1, preview: c.current }
  if (a.type === "listen" && c.takes.some((t) => t.id === a.id))
    return { ...c, preview: a.id, phase: "idle" }
  if (!selected || dirty(c)) return c
  if (a.type === "restore")
    return { ...c, draft: selected.settings, current: selected.id, phase: "restored" }
  if (a.type === "trim" && c.current === c.preview && validCut(a.range, seconds(selected)))
    return save(c, slice(selected.pcm, a.range), a.range)
  return c
}
