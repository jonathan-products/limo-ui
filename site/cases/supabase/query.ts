import { fields, visible, type Role, type Issue, type FieldName } from "./store"
export const samples = {
  all: "SELECT *\nFROM public.issues\nORDER BY id DESC;",
  active:
    "SELECT id, title, owner, points\nFROM public.issues\nWHERE status = 'open'\nORDER BY points DESC\nLIMIT 8;",
  count: "SELECT count(*) FROM public.issues;",
  broken: "SELECT id, title, assignee\nFROM public.issues\nORDER BY id DESC;",
  empty: "SELECT * FROM public.issues\nWHERE id = 9999;",
}
export type Sample = keyof typeof samples
export type Problem = "column" | "syntax" | "table" | "limit" | "blank" | "tooLong" | "duplicate"
export type Result = {
  rows: readonly Issue[]
  fields: readonly FieldName[]
  error?: Problem
  detail?: string
  count?: number
}
const failure = (error: Problem, detail?: string): Result => ({ rows: [], fields: [], error, detail })
const isField = (v: string): v is FieldName => fields.some((f) => f === v)
// A single fixed grammar over in-memory records. Never send SQL to an engine.
const select =
  /^select\s+(\*|count\(\*\)|\w+(?:\s*,\s*\w+)*)\s+from\s+((?:\w+\.)?\w+)(?:\s+where\s+(\w+)\s*=\s*(?:'([^';\r\n]*)'|(\d+)))?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?\s*;?$/i
export function execute(input: string, rows: readonly Issue[], role: Role, team: boolean): Result {
  if (input.length > 2000) return failure("tooLong")
  if (!input.trim()) return failure("blank")
  const parsed = select.exec(input.trim())
  if (!parsed) return failure("syntax")
  const [, projection, table, filter, text, number, sort, direction, limit] = parsed
  if (!["issues", "public.issues"].includes(table.toLowerCase())) return failure("table", table)
  const count = projection.toLowerCase() === "count(*)"
  const list = count || projection === "*" ? fields : projection.toLowerCase().split(/\s*,\s*/)
  const order = sort?.toLowerCase()
  const key = filter?.toLowerCase()
  if (new Set(list).size !== list.length) return failure("duplicate")
  const bad = [...list, key, order].find((f) => f && !isField(f))
  if (bad) return failure("column", bad)
  if (count && order) return failure("syntax")
  const max = limit === undefined ? undefined : Number(limit)
  if (max !== undefined && max > 100) return failure("limit")
  const matches = visible(rows, role, team).filter(
    (row) => !key || !isField(key) || String(row[key]) === (text ?? number),
  )
  if (count) return max === 0 ? failure("limit") : { rows: [], fields: [], count: matches.length }
  const sorted =
    order && isField(order)
      ? [...matches].sort((a, b) => {
          const sign = direction?.toLowerCase() === "desc" ? -1 : 1
          return (
            sign *
            (order === "id" || order === "points"
              ? Number(a[order]) - Number(b[order])
              : String(a[order]).localeCompare(String(b[order]), "en"))
          )
        })
      : matches
  return { fields: list.filter(isField), rows: sorted.slice(0, max) }
}
