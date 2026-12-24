import type { RichTextRun } from "@limo-ui/react"
import { words, type Words } from "./words"

export type PageId = "harbor" | "recordings" | "access"
type Copy = keyof Words
export type Task = { name: string; key?: Copy; owner: string; done: boolean }
export type Note = { id: string; author?: string; key?: Copy; body: string }
export type Block = {
  id: string
  kind: "paragraph" | "heading" | "callout"
  key?: Copy
  runs?: readonly RichTextRun[]
  comments: Note[]
  resolved: boolean
  task?: Task
}
export function blank(id: string): Block {
  return { id, kind: "paragraph", comments: [], resolved: false }
}
function seed(key: Copy, kind: Block["kind"] = "paragraph"): Block {
  return { ...blank(key), key, kind }
}
export function runs(block: Block, w: Words) {
  return block.runs ?? (block.key ? [{ text: w[block.key] }] : [])
}
export function plain(block: Block, w: Words) {
  return runs(block, w)
    .map((run) => run.text)
    .join("")
}
export function taskName(task: Task, w: Words) {
  return task.key ? w[task.key] : task.name
}
export const team = ["Nora Lin", "Eli Park", "Mira Chen"]
type Snapshot = readonly Block[]
export type Book = {
  present: Snapshot
  past: Snapshot[]
  future: Snapshot[]
  saved: Snapshot
  typing?: string
}
function book(present: Snapshot): Book {
  return { past: [], present, saved: present, future: [] }
}
function action(key: Copy, owner: string, done = false): Block {
  return {
    ...seed(key === "record" ? "deck" : key === "review" ? "gate" : "mix"),
    task: { name: "", key, owner, done },
  }
}
export const books: Record<PageId, Book> = {
  harbor: book([
    seed("intro"),
    seed("h1", "heading"),
    {
      ...seed("route"),
      comments: [
        { id: "q", author: team[2], key: "q", body: "" },
        { id: "a", author: team[1], key: "a", body: "" },
      ],
    },
    seed("call", "callout"),
    seed("h2", "heading"),
    action("record", team[1]),
    action("review", team[2], true),
    seed("check"),
  ]),
  recordings: book([seed("h3", "heading"), seed("mic"), seed("sound", "callout"), action("edit", team[0])]),
  access: book([seed("h4", "heading"), seed("ramp"), seed("text", "callout")]),
}
export const pages = Object.keys(books) as PageId[]
export type Action = "undo" | "redo" | "save" | "restore"
export function advance(book: Book, action: Action | Snapshot, typing?: string): Book {
  const { present, future, past, saved } = book
  if (action === "undo")
    return past.length
      ? { present: past[past.length - 1], saved, future: [present, ...future], past: past.slice(0, -1) }
      : book
  if (action === "redo")
    return future.length
      ? { present: future[0], saved, past: [...past, present], future: future.slice(1) }
      : book
  if (action === "save") return { ...book, typing: undefined, saved: present }
  const next = action === "restore" ? saved : action
  if (next === present) return book
  return {
    saved,
    present: next,
    typing,
    past: typing && book.typing === typing ? past : [...past.slice(-79), present],
    future: [],
  }
}
export function move(page: Snapshot, id: string, step: number) {
  const index = page.findIndex((item) => item.id === id)
  if (index < 0 || !page[index + step]) return page
  const others = page.filter((item) => item.id !== id)
  return [...others.slice(0, index + step), page[index], ...others.slice(index + step)]
}
const samples = Object.values(words).flatMap(
  (w) =>
    [
      [w.route, w.routeEdit],
      [w.intro, w.introEdit],
      [w.call, w.callEdit],
      [w.mic, w.micEdit],
      [w.ramp, w.rampEdit],
    ] as const,
)
export function rewrite(text: string) {
  const match = samples.find(([source]) => text === source)
  if (match) return match[1]
  const clean = text.trim().replace(/\s+/g, " ")
  if (!clean || text.length > 600) return ""
  const short = clean
    .replace(/^(?:we need to |we should |please |in order to |我们需要|我们应该|请)/iu, "")
    .replace(/\bvery /gi, "")
    .replace(/进行一个/g, "进行")
  const result = short.charAt(0).toUpperCase() + short.slice(1)
  if (result && result !== text) return result
  return /[\u4e00-\u9fff]/u.test(clean)
    ? words["zh-CN"].summary + "｜" + clean
    : words.en.summary + " — " + clean
}
