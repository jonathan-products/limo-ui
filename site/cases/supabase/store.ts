export const members = ["mira", "sol", "rui"] as const
export const roles = ["postgres", "mira", "sol", "anon"] as const
export const states = ["open", "review", "closed"] as const
export const scopes = ["private", "team", "public"] as const
export const fields = ["id", "title", "status", "owner", "scope", "points"] as const
export type Role = (typeof roles)[number]
export type FieldName = (typeof fields)[number]
export type Issue = {
  id: string
  title: string
  status: (typeof states)[number]
  owner: (typeof members)[number]
  scope: (typeof scopes)[number]
  points: number
}
export type Store = { rows: readonly Issue[]; last?: { before?: Issue; after: Issue; actor: Role } }
const fixtures: readonly [string, Issue["owner"], Issue["scope"], Issue["status"], number][] = [
  ["Retry delayed webhooks", "mira", "private", "open", 5],
  ["Restore archived projects", "sol", "team", "review", 3],
  ["Improve export progress", "rui", "public", "closed", 2],
  ["Cache workspace badges", "mira", "team", "open", 3],
  ["Recover expired invites", "sol", "private", "open", 8],
  ["Reduce search latency", "rui", "team", "review", 5],
  ["Pin active conversations", "mira", "public", "closed", 2],
  ["Resolve duplicate alerts", "sol", "team", "open", 3],
  ["Keep offline edits", "rui", "private", "review", 8],
  ["Review retention defaults", "mira", "team", "review", 5],
  ["Add high contrast labels", "sol", "public", "closed", 1],
  ["Preview import conflicts", "rui", "team", "open", 5],
  ["Rotate test fixtures", "mira", "private", "closed", 2],
  ["Audit draft permissions", "sol", "private", "review", 3],
  ["Group related updates", "rui", "team", "review", 5],
  ["Sync unread counts", "mira", "team", "open", 5],
  ["Split large attachments", "sol", "team", "closed", 3],
  ["Inspect sandbox usage", "rui", "private", "open", 2],
]
export const initial: Store = {
  rows: fixtures.map(([title, owner, scope, status, points], index) => ({
    id: String(1042 - index),
    title,
    owner,
    scope,
    status,
    points,
  })),
}
export const canEdit = (role: Role, row: Issue) => role === "postgres" || role === row.owner
export function canRead(role: Role, row: Issue, team: boolean) {
  return canEdit(role, row) || row.scope === "public" || (team && role !== "anon" && row.scope === "team")
}
export const visible = (rows: readonly Issue[], role: Role, team: boolean) =>
  rows.filter((r) => canRead(role, r, team))
export const newIssue = (role: Role): Issue => ({
  id: "",
  title: "",
  status: "open",
  scope: "private",
  owner: role === "sol" ? "sol" : "mira",
  points: 1,
})
export function invalid(row: Issue) {
  if (!row.title.trim() || row.title.trim().length > 80) return "badTitle"
  if (!Number.isInteger(row.points) || row.points < 1 || row.points > 13) return "badPoints"
  if (!scopes.includes(row.scope) || !states.includes(row.status) || !members.includes(row.owner))
    return "badField"
}
export function commit(store: Store, actor: Role, draft: Issue): Store {
  const before = store.rows.find((r) => r.id === draft.id)
  if (invalid(draft) || !canEdit(actor, draft)) return store
  if (draft.id && (!before || !canEdit(actor, before))) return store
  const id = draft.id || String(Number(store.rows[0].id) + 1)
  const after = { ...draft, id, title: draft.title.trim() }
  if (before && fields.every((key) => before[key] === after[key])) return store
  const rows = before ? store.rows.map((r) => (r.id === id ? after : r)) : [after, ...store.rows]
  return { rows, last: { before, after, actor } }
}
export function undo(store: Store, actor: Role): Store {
  const op = store.last
  if (!op || actor !== op.actor || !canEdit(actor, op.after)) return store
  const { before, after } = op
  if (before && !canEdit(actor, before)) return store
  return {
    rows: before
      ? store.rows.map((r) => (r.id === after.id ? before : r))
      : store.rows.filter((r) => r.id !== after.id),
  }
}
