import type { ResearchSource } from "@limo-ui/react"

export const scopes = ["All sources", "Pilot logs", "Team notes"] as const
export type Scope = (typeof scopes)[number]
export type Tool = { name: string; fee: number; minutes: number; votes: number; use: string }
export type Document = ResearchSource & {
  publisher: string
  location: string
  excerpt: string
  collection: Exclude<Scope, "All sources">
  tool?: Tool
}

const tools: Tool[] = [
  { name: "Nori", fee: 18, minutes: 86, votes: 5, use: "Research synthesis" },
  { name: "Moss", fee: 12, minutes: 54, votes: 2, use: "Meeting notes" },
  { name: "Kite", fee: 24, minutes: 71, votes: 1, use: "Prototype reviews" },
]
function log(tool: Tool, index: number): Document {
  const { name, fee, minutes, votes, use } = tool
  return {
    id: name,
    title: name + " pilot results",
    publisher: "Design Ops",
    collection: "Pilot logs",
    location: "Week 4 · Sheet " + (index + 1),
    tool,
    excerpt: `We tested ${name} for ${use.toLowerCase()}. At $${fee} per seat per month, our eight designers saved a median of ${minutes} minutes each week. ${votes} of 8 chose it as their first pick.`,
  }
}
const budget: Document = {
  id: "budget",
  title: "Pilot budget & rollout",
  publisher: "Studio Finance",
  location: "Decision 03 · §2",
  collection: "Team notes",
  excerpt:
    "Set a ceiling of $160 per month for all eight design seats. Review adoption after four weeks before adding more seats.",
}
const policy: Document = {
  id: "policy",
  title: "Data handling rules",
  publisher: "Trust team",
  location: "Playbook · §4",
  collection: "Team notes",
  excerpt:
    "Only synthetic briefs and public assets are approved for the pilot. Do not upload client files or identifiable interview transcripts.",
}
export const library: Document[] = [...tools.map(log), budget, policy]
export const questions = [
  "Which AI tool fits our design team?",
  "What will eight seats cost?",
  "Can we use client files?",
  "Which tool saves the most time?",
]
export const stages = ["Search the collection", "Check the passages", "Write the brief"]

function intent(text: string) {
  if (/privacy|policy|client|confidential|upload|security|data handling|隐私|安全|客户/i.test(text))
    return "policy"
  if (/budget|rollout|adoption|预算|推广/i.test(text)) return "budget"
  if (/cost|seat|cheapest|price|pricing|spend|how much|费用|成本|价格|多少钱/i.test(text)) return "cost"
  if (/time|fastest|minutes|hours|speed|效率|时间/i.test(text)) return "time"
  if (/vote|prefer|popular|投票|偏好/i.test(text)) return "votes"
  if (/compare|comparison|\bai\b|pilot|design team|tool|recommend|比较|对比|工具|推荐/i.test(text))
    return "compare"
  return "unknown"
}
export function research(question: string, scope: Scope, previous?: { names: string[] }) {
  const named = tools.filter((tool) => question.toLowerCase().includes(tool.name.toLowerCase()))
  const kind = intent(question)
  const topic = kind === "unknown" && named.length ? "compare" : kind
  const names = named.length
    ? named.map((item) => item.name)
    : /\bit\b|\bits\b|\bthat one\b|它/i.test(question)
      ? (previous?.names ?? [])
      : []
  const matched = library.filter((source) => {
    if (topic === "unknown") return false
    if (topic === "policy") return source === policy
    if (topic === "budget" && source === policy) return false
    if (source.tool) return !names.length || names.includes(source.id)
    return topic === "compare" || ((topic === "budget" || topic === "cost") && source === budget)
  })
  const documents = matched.filter((item) => scope === "All sources" || scope === item.collection)
  // A budget cap alone cannot answer a seat price question.
  if (topic === "cost" && !documents.some((item) => item.tool)) {
    return { question, scope, topic, names, documents: [], blocked: true }
  }
  return { question, scope, topic, names, documents, blocked: !documents.length && !!matched.length }
}
export type Turn = ReturnType<typeof research> & {
  step: number
  paused: boolean
  perSeat?: boolean
  expanded?: boolean
}
export interface Thread {
  id: number
  title: string
  draft: string
  scope: Scope
  turns: Turn[]
  selected: number
  source: string | null
  occurrence: number
}
export function blank(id: number): Thread {
  return {
    id,
    title: "New research",
    draft: "",
    scope: "All sources",
    turns: [],
    selected: 0,
    source: null,
    occurrence: 0,
  }
}
export function submit(
  thread: Thread,
  question: string,
  scope = thread.scope,
  context = thread.turns.at(-1),
): Thread {
  const text = question.trim()
  if (!text || text.length > 320 || pending(thread.turns.at(-1))) return thread
  const turn = { ...research(text, scope, context), step: 0, paused: false }
  return {
    ...thread,
    title: thread.turns.length ? thread.title : text,
    draft: "",
    scope,
    turns: [...thread.turns, turn],
    selected: thread.turns.length,
    source: null,
    occurrence: 0,
  }
}
export function pending(turn?: Turn) {
  return Boolean(turn && turn.step < stages.length)
}
export function updateLast(thread: Thread, changes: Partial<Turn>): Thread {
  const last = thread.turns.at(-1)
  if (!last) return thread
  return { ...thread, turns: [...thread.turns.slice(0, -1), { ...last, ...changes }] }
}
export function initial() {
  return ["AI tools for design", "Eight-seat budget", "Data handling rules", "Time saved in the pilot"].map(
    (title, id) => {
      const thread = submit(blank(id), questions[id])
      return { ...updateLast(thread, { step: 3 }), title }
    },
  )
}
export function visibleDocs(turn?: Turn) {
  return turn && turn.step > 0 ? turn.documents : []
}
