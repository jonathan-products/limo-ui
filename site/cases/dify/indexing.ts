import type { Words } from "./words"
export const defaults = { size: 180, overlap: 20, separator: "paragraph" }
export const settings = { limit: 3, threshold: 35, weight: 60, hybrid: true }
export type Options = typeof settings
export type Draft = typeof defaults & { name: string; text: string; id: string; revision: number }
export type Chunk = { text: string; start: number; end: number }
export type Failure = "tooMany" | "notText"
export type Document = Draft & { chunks: Chunk[]; postings: Map<string, number[]>; failure?: Failure }
export const ids = ["returns", "orders", "shipping", "refunds", "broken"] as const
export function source(t: Words, id: (typeof ids)[number] | "new"): Draft {
  const text = {
    returns: t.returnsText,
    orders: t.ordersText,
    shipping: t.shippingText,
    refunds: t.refundsText,
    broken: "---\n…\n---",
    new: t.newText,
  }[id]
  return { ...defaults, id, name: t[id], text, revision: 1 }
}
export function library(t: Words) {
  return ids.map((id) => indexDoc(source(t, id)))
}
export function validate(d: Draft, docs: Document[]) {
  if (!d.name.trim()) return "missingName"
  if (!d.text.trim()) return "missingText"
  if (docs.some((x) => x.id !== d.id && x.name.trim().toLowerCase() === d.name.trim().toLowerCase()))
    return "duplicate"
  return null
}
export function split(text: string, { size, overlap, separator }: typeof defaults): Chunk[] {
  if (!Number.isInteger(size) || !Number.isInteger(overlap) || size <= overlap || overlap < 0) return []
  const pattern =
    separator === "line" ? /[^\n]+/gu : separator === "paragraph" ? /[^\n]+(?:\n[^\n]+)*/gu : /[^]+/gu
  let units = 0
  return Array.from(text.matchAll(pattern)).flatMap((match) => {
    const chars = Array.from(match[0])
    const offset = match.index! - units
    units += match[0].length - chars.length
    const count = 1 + Math.ceil(Math.max(0, chars.length - size) / (size - overlap))
    return Array.from({ length: count }, (_, i) => {
      const start = i * (size - overlap)
      const body = chars.slice(start, start + size)
      return { text: body.join(""), start: offset + start, end: offset + start + body.length }
    }).filter((c) => c.text.trim())
  })
}
const aliases = [
  ["gift", "present", "礼物", "礼品"],
  ["receipt", "invoice", "收据", "发票"],
  ["return", "refund", "退货", "退款"],
  ["without", "missing", "没有", "缺少"],
  ["shipping", "delivery", "配送", "送达"],
  ["tracking", "物流"],
  ["order", "订单"],
  ["credit", "余额"],
]
const skip = new Set([
  "can",
  "i",
  "a",
  "the",
  "to",
  "do",
  "an",
  "is",
  "of",
  "how",
  "my",
  "吗",
  "可",
  "以",
  "的",
  "我",
  "能",
  "了",
])
const pattern =
  /礼物|礼品|收据|发票|退货|退款|没有|缺少|配送|送达|物流|订单|余额|\p{Script=Han}|[\p{Script=Latin}\p{N}]+|[\p{L}]/gu
export function terms(text: string) {
  return [...new Set((text.toLowerCase().match(pattern) ?? []).filter((x) => !skip.has(x)))]
}
export function indexDoc(input: Draft): Document {
  const chunks = split(input.text, input)
  const entries =
    chunks.length > 40
      ? []
      : chunks.flatMap((chunk, index) => terms(chunk.text).map((term) => ({ term, index })))
  const postings = new Map<string, number[]>()
  for (const { term, index } of entries) postings.set(term, [...(postings.get(term) ?? []), index])
  const failure = chunks.length > 40 ? "tooMany" : !entries.length ? "notText" : undefined
  return { ...input, name: input.name.trim(), chunks, postings, failure }
}
export type Hit = {
  doc: Document
  chunk: Chunk
  index: number
  score: number
  exact: string[]
  related: { from: string; to: string }[]
  missing: string[]
}
function candidates(doc: Document, keys: string[], weight: number) {
  if (doc.failure) return []
  const matches = keys.map((key) => {
    const group = weight ? aliases.find((row) => row.includes(key)) : undefined
    return { key, synonyms: group?.filter((term) => term !== key) ?? [] }
  })
  return doc.chunks.flatMap((chunk, index) => {
    const includes = (key: string) => doc.postings.get(key)?.includes(index)
    const exact = keys.filter(includes)
    const related = matches.flatMap(({ key, synonyms }) => {
      const to = synonyms.find(includes)
      return !includes(key) && to ? [{ from: key, to }] : []
    })
    if (!exact.length && !related.length) return []
    const missing = keys.filter((k) => !exact.includes(k) && !related.some((pair) => pair.from === k))
    const score = Math.round((exact.length * 100 + related.length * weight) / keys.length)
    return [{ doc, chunk, index, exact, related, missing, score }]
  })
}
export function search(docs: Document[], input: string, options: Options, id: number) {
  const query = input.trim()
  const keys = terms(query)
  const hits = docs
    .flatMap((doc) => candidates(doc, keys, options.hybrid ? options.weight : 0))
    .sort((a, b) => b.score - a.score)
  const passed = hits.filter((hit) => hit.score >= options.threshold)
  return {
    id,
    query,
    keys,
    options,
    hits: passed.slice(0, options.limit),
    total: hits.length,
    qualified: passed.length,
    docs,
  }
}
export type Run = ReturnType<typeof search>
export function compare(a: Run, b: Run) {
  if (a.query !== b.query) return []
  const matches = new Map<Hit, Hit>()
  const remaining = new Set(a.hits)
  // Reserve unchanged passages before pairing edits at the old offset.
  for (const field of ["text", "start"] as const) {
    for (const after of b.hits) {
      if (matches.has(after)) continue
      const before = [...remaining].find(
        (h) => h.doc.id === after.doc.id && h.chunk[field] === after.chunk[field],
      )
      if (before) {
        matches.set(after, before)
        remaining.delete(before)
      }
    }
  }
  const paired = b.hits.map((after, rank) => {
    const before = matches.get(after)
    const changed =
      before &&
      (before.score !== after.score ||
        before.chunk.text !== after.chunk.text ||
        a.hits.indexOf(before) !== rank)
    return { before, after, kind: !before ? "added" : changed ? "updated" : "same" } as const
  })
  return [
    ...paired,
    ...[...remaining].map((before) => ({ before, after: undefined, kind: "removed" }) as const),
  ]
}
export function highlight(hit: Hit) {
  const synonyms = hit.related.map((x) => x.to)
  const text = hit.chunk.text
  const spans = Array.from(text.matchAll(pattern))
  return spans.flatMap((m, i) => {
    const end = m.index! + m[0].length
    return [
      { text: text.slice(i ? spans[i - 1].index! + spans[i - 1][0].length : 0, m.index), active: false },
      {
        text: m[0],
        active: hit.exact.includes(m[0].toLowerCase()) || synonyms.includes(m[0].toLowerCase()),
        synonym: synonyms.includes(m[0].toLowerCase()),
      },
      { text: i === spans.length - 1 ? text.slice(end) : "", active: false },
    ]
  })
}
