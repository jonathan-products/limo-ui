import type { Locale } from "../../i18n"
import { channels, seed, type Message, type Text } from "./messages"

export const translate = (body: Text, locale: Locale) => (typeof body === "string" ? body : body[locale])
export const resolve = (id: string) => seed.find((m) => m.id === id)
export function address(href: string, id: string) {
  const url = new URL(href)
  const lang = url.searchParams.get("lang")
  url.search = ""
  if (lang === "en" || lang === "zh-CN") url.searchParams.set("lang", lang)
  url.searchParams.set("slackMessage", id)
  url.hash = "/cases/slack"
  return url.href
}
export const isChannel = (key: string) => channels.some((c) => c.id === key)
export function channelOf(messages: Message[], key: string) {
  return isChannel(key) ? key : messages.find((m) => m.id === key && !m.parent)?.channel
}
export function scope(messages: Message[], key: string) {
  return messages.filter((m) => m.channel === key || m.parent === key || m.id === key)
}
export type Row = { id: string; body: Text; task: boolean; done: boolean; text?: string }
export function summary(messages: Message[], previous: Row[] = []): Row[] {
  return messages.map((m) => {
    const existing = previous.find((r) => r.id === m.id)
    if (existing) return existing
    const raw = typeof m.body === "string" ? m.body : ""
    const task = raw.replace(/^(?:\[\s?\]|todo[:：]|待办[:：])\s*/i, "")
    const todo = m.task || (task !== raw && task ? task : undefined)
    return { id: m.id, body: todo ?? m.note ?? m.body, task: !!todo, done: false }
  })
}
export type Store = {
  messages: Message[]
  drafts: Record<string, string>
  failed: Record<string, string>
  mine: Record<string, string[]>
  saved: string[]
  first: Record<string, string>
}
export function start(): Store {
  return {
    messages: seed,
    drafts: {},
    failed: {},
    mine: {},
    saved: [],
    first: { "night-train": "caption", "art-desk": "art", "field-notes": "road", jo: "bike" },
  }
}
type Action =
  | { type: "draft"; key: string; value: string }
  | { type: "send"; key: string; body: string; offline: boolean }
  | { type: "retry" | "discard"; key: string }
  | { type: "save"; id: string }
  | { type: "react"; id: string; icon: string }
  | { type: "read"; channel: string; first: string }
const toggle = (arr: string[], value: string) =>
  arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value]
export function reduce(s: Store, a: Action): Store {
  switch (a.type) {
    case "save":
      return { ...s, saved: toggle(s.saved, a.id) }
    case "read":
      return { ...s, first: { ...s.first, [a.channel]: a.first } }
    case "react":
      return { ...s, mine: { ...s.mine, [a.id]: toggle(s.mine[a.id] ?? [], a.icon) } }
    case "draft":
      return { ...s, drafts: { ...s.drafts, [a.key]: a.value } }
    case "discard":
      return { ...s, failed: { ...s.failed, [a.key]: "" } }
  }
  const { key } = a
  const channel = channelOf(s.messages, key)
  const body = a.type === "send" ? a.body.trim() : s.failed[key]
  if (!channel || !body || (a.type === "send" && s.failed[key])) return s
  if (a.type === "send" && a.offline) return { ...s, failed: { ...s.failed, [key]: body } }
  const minutes = 9 * 60 + 34 + s.messages.length - seed.length
  const time = new Date(minutes * 60000).toISOString().slice(11, 16)
  const sent: Message = {
    id: "post-" + s.messages.length,
    channel,
    author: 4,
    time,
    body,
    parent: key === channel ? undefined : key,
  }
  return { ...s, messages: [...s.messages, sent], failed: { ...s.failed, [key]: "" } }
}
