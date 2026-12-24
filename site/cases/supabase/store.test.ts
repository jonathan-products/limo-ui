import { expect, it } from "vitest"
import { initial, visible, commit, undo, canEdit, roles } from "./store"
import { execute, samples } from "./query"
it("computes role scopes for the current and draft read policies", () => {
  expect(roles.map((role) => visible(initial.rows, role, true).length)).toEqual([18, 14, 14, 3])
  expect(visible(initial.rows, "mira", false)).toHaveLength(8)
  expect(visible(initial.rows, "anon", true).every((r) => r.scope === "public")).toBe(true)
  expect(visible(initial.rows, "sol", true).map((r) => r.id)).not.toContain("1042")
  expect(canEdit("anon", initial.rows[0])).toBe(false)
})
it("validates the old and replacement records and rechecks rollback authority", () => {
  const original = initial.rows[0]
  const update = { ...original, title: "  Retry with backoff  " }
  const saved = commit(initial, "mira", update)
  expect(saved.rows[0].title).toBe("Retry with backoff")
  expect(initial.rows[0].title).not.toBe(saved.rows[0].title)
  expect(undo(saved, "sol")).toBe(saved)
  expect(undo(saved, "mira").rows).toEqual(initial.rows)
  expect(undo(initial, "postgres")).toBe(initial)
  expect(commit(initial, "mira", { ...update, owner: "sol" })).toBe(initial)
  expect(commit(initial, "sol", { ...update, owner: "sol" })).toBe(initial)
  expect(commit(initial, "postgres", { ...update, title: " " })).toBe(initial)
  expect(commit(initial, "postgres", { ...update, scope: "bad" as never })).toBe(initial)
  expect(commit(initial, "postgres", original)).toBe(initial)
})
it("inserts a unique issue and only undoes the last local operation", () => {
  const row = { ...initial.rows[0], id: "", title: "Inserted" }
  const db = commit(initial, "sol", { ...row, owner: "sol" })
  expect(db.rows[0]).toMatchObject({ id: "1043", owner: "sol" })
  expect(commit(initial, "anon", row)).toBe(initial)
  expect(commit(initial, "mira", { ...row, id: "9000" })).toBe(initial)
  expect(undo(db, "sol").rows).toEqual(initial.rows)
})
it("limits projections after policy filtering, equality and sorting", () => {
  expect(
    execute(
      "SELECT id, title FROM public.issues WHERE scope = 'private' ORDER BY id DESC LIMIT 1;",
      initial.rows,
      "mira",
      true,
    ),
  ).toMatchObject({ fields: ["id", "title"], rows: [{ id: "1042" }] })
  expect(execute("select count(*) from issues", initial.rows, "anon", true)).toMatchObject({ count: 3 })
  expect(execute("select * from issues where id=1042", initial.rows, "sol", true)).toMatchObject({
    rows: [],
  })
  expect(execute("select * from issues limit 0", initial.rows, "postgres", true)).toMatchObject({
    rows: [],
  })
  expect(execute(samples.all, initial.rows, "mira", false).rows).toHaveLength(8)
  expect(execute(samples.broken, initial.rows, "mira", true)).toMatchObject({
    error: "column",
    detail: "assignee",
  })
})
it.each([
  "delete from issues",
  "select 1; select * from issues",
  "select * from auth.users",
  "select id from issues where id = 1 OR true",
  "select * from issues limit 500",
  "select __proto__ from issues",
  "select id, id from issues",
  "select * from issues order by x",
  "select * from issues where y='x'",
  "x".repeat(2001),
  "",
])("rejects unsupported syntax without exposing old rows %#", (sql) => {
  const result = execute(sql, initial.rows, "postgres", true)
  expect(result.error).toBeTruthy()
  expect(result.rows).toEqual([])
})
