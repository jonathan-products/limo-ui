import { copy, type Copy } from "./copy"
export const ids = ["extract", "board", "note", "snippets", "tidy", "vault", "log"] as const
export type Id = (typeof ids)[number]
export const meta = {
  extract: ["ai", "source", "tasks todo 任务 待办 ai shortcut 快捷键 提取"],
  board: ["tools", "listHint", "tasks checklist 清单"],
  note: ["text", "noteHint", "brief note 写作"],
  snippets: ["tools", "snipHint", "snippets templates 片段"],
  tidy: ["ai", "source", "format clean ai shortcut 快捷键"],
  vault: ["secure", "vaultHint", "vault access locked 权限"],
  log: ["history", "logHint", "recents history 历史"],
} as const
type Task = { text: string; done: boolean }
export type Data = { note?: string; tasks: Task[] }
export type Workspace = {
  pins: Id[]
  recent: Id[]
  keys: Partial<Record<Id, number>>
  data: Data
  past: Data[]
  access: boolean
}
export const initial: Workspace = {
  pins: ["extract", "board"],
  recent: ["note", "snippets"],
  keys: { extract: 1, board: 2 },
  data: { tasks: [] },
  past: [],
  access: false,
}
export function taskList(data: Data, t: Copy) {
  return data.tasks.length ? data.tasks : [{ text: t.first, done: false }]
}
export type Action =
  | { type: "pin" | "visit" | "forget"; id: Id }
  | { type: "write"; data: Data }
  | { type: "undo" | "access" }
  | { type: "bind"; id: Id; slot: number }
export const assigned = (s: Workspace, slot: number) => ids.find((id) => s.keys[id] === slot)
export function reduce(s: Workspace, a: Action): Workspace {
  switch (a.type) {
    case "pin":
      return { ...s, pins: s.pins.includes(a.id) ? s.pins.filter((id) => id !== a.id) : [...s.pins, a.id] }
    case "forget":
      return { ...s, recent: s.recent.filter((id) => id !== a.id) }
    case "visit":
      return { ...s, recent: [a.id, ...s.recent.filter((id) => id !== a.id)] }
    case "write":
      return { ...s, data: a.data, past: [s.data, ...s.past].slice(0, 20) }
    case "undo":
      return s.past.length ? { ...s, data: s.past[0], past: s.past.slice(1) } : s
    case "access":
      return { ...s, access: !s.access }
    case "bind": {
      const taken = assigned(s, a.slot)
      if (taken && taken !== a.id) return s
      return { ...s, keys: { ...s.keys, [a.id]: a.slot || undefined } }
    }
  }
}
export function results(s: Workspace, q: string) {
  const terms = q.toLowerCase().trim().split(/\s+/)
  function rank(id: Id) {
    const words = [copy.en[id], copy["zh-CN"][id], meta[id][2]].join(" ").toLowerCase()
    return terms.filter((term) => !words.includes(term)).length
  }
  return Array.from(new Set([...s.pins, ...s.recent, ...ids]))
    .filter((id) => {
      const [kind, detail, alias] = meta[id]
      const haystack = [alias, ...Object.values(copy).flatMap((t) => [t[id], t[detail], t[kind]])]
        .join(" ")
        .toLowerCase()
      return terms.every((term) => haystack.includes(term))
    })
    .sort((a, b) => rank(a) - rank(b))
    .map((id) => ({ id, group: group(s, id, q.trim()) }))
}
function group(s: Workspace, id: Id, q: string): "favorites" | "results" | "recent" | "catalog" {
  if (q) return "results"
  if (s.pins.includes(id)) return "favorites"
  return s.recent.includes(id) ? "recent" : "catalog"
}
const normalize = (text: string) => text.trim().replace(/\s+/g, " ")
export function tidy(text: string) {
  return [...new Set(text.split("\n").map(normalize).filter(Boolean))].join("\n")
}
export function extract(text: string, existing: Task[]) {
  const found = text
    .split("\n")
    .map((line) => line.trim().match(/^(?:todo[:：]|待办[:：]|-\s*\[ \])\s*(.+)$/i)?.[1] ?? "")
    .map(normalize)
    .filter(Boolean)
  const keys = found.map((v) => v.toLowerCase())
  return found.filter(
    (v, i) =>
      keys.indexOf(keys[i]) === i &&
      !existing.some((task) => normalize(task.text).toLowerCase() === v.toLowerCase()),
  )
}
