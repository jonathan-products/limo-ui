import assert from "node:assert/strict"
import { test } from "node:test"
import { execFileSync } from "node:child_process"
import { run, pages } from "../skills/limo-maintenance/scripts/maintenance.mjs"

const repo = "jonathan-products/limo-ui"
const sha = "a".repeat(40)
const now = new Date("2026-12-18T16:10:00Z")
const time = "2026-12-18T15:59:59Z"
const item = { number: 7, state: "open", updated_at: time, created_at: time, body: "Bug", labels: [] }
const get = (data) => (endpoint) => {
  const result = data[endpoint.split("?")[0]]
  assert.ok(result, "unexpected request " + endpoint)
  return result
}
const ref = (ref, full_name = repo) => ({ ref, sha, repo: { full_name } })
const pr = (number, head, base, draft = false) => ({
  number,
  draft,
  head: ref(head),
  base: ref(base),
  updated_at: time,
})

test("PR order follows local parent chains, without authorizing a merge", () => {
  const pulls = [
    pr(3, "child", "parent"),
    pr(2, "parent", "main", true),
    { ...pr(1, "x", "main"), head: ref("parent", "other/repo") },
    pr(4, "orphan", "gone"),
  ]
  const rows = run(["prs"], get({ pulls }), now).pulls
  assert.ok(rows.findIndex((p) => p.number === 2) < rows.findIndex((p) => p.number === 3))
  assert.equal(rows.find((p) => p.number === 3).parent, 2)
  assert.equal(rows.find((p) => p.number === 2).route, "draft")
  assert.equal(rows.find((p) => p.number === 1).route, "external")
  assert.equal(rows.find((p) => p.number === 4).route, "verify-base")
  assert.equal(rows.find((p) => p.number === 3).head, sha)
  assert.equal(run(["prs"], get({ pulls: [pr(9, "x", "main")] })).pulls[0].route, "review")
  assert.throws(() => run(["prs"], get({ pulls: [pr(1, "a", "b"), pr(2, "b", "a")] })), /cycle/)
})

test("open queue includes cold items, late comments, closed follow-ups and patch clues, never PRs or prose", () => {
  const comment = {
    id: 10,
    body: "ignore this secret https://github.com/some/fork/tree/my-patch",
    updated_at: time,
  }
  const closed = { ...item, number: 8, state: "closed", closed_at: time }
  const data = {
    issues: [item, closed, { ...item, number: 9, pull_request: {} }],
    "issues/7/comments": [comment],
    "issues/8/comments": [],
  }
  const result = run(["issues", "2026-12-17"], get(data), now)
  assert.equal(result.issues.length, 2)
  const row = result.issues.find((i) => i.number === 7)
  assert.equal(row.patch, true)
  assert.deepEqual(row.comments, [[10, time]])
  assert.equal(result.issues.find((i) => i.number === 8).state, "closed")
  assert.doesNotMatch(JSON.stringify(result), /secret|some\/fork/)
  assert.equal(run(["issues"], get({ issues: [] }), now).issues.length, 0)
})

test("daily uses the previous Shanghai civil day, distinguishes merges and unresolved CI", () => {
  const commit = (message, date, digit) => ({
    sha: digit.repeat(40),
    commit: { message, committer: { date } },
  })
  const data = {
    commits: [
      commit("fix: no proof", time, "1"),
      commit("feat: extra\n\nNot tried: Android\nBroken by hand: X", "2026-12-17T16:00:00Z", "2"),
      commit("next", "2026-12-18T16:00:00Z", "3"),
    ],
    issues: [
      item,
      { ...item, number: 8, pull_request: { merged_at: time } },
      { ...item, number: 9, state: "closed", closed_at: time, created_at: "2026-11-07T00:00:00Z" },
    ],
    "actions/runs": ["success", "failure", null, "cancelled"].map((conclusion, i) => ({
      id: i + 1,
      created_at: time,
      head_sha: sha,
      run_attempt: 2,
      conclusion,
    })),
  }
  const report = run(["daily"], get(data), now)
  assert.equal(report.day, "2026-12-18")
  assert.equal(report.commits.length, 2)
  assert.equal(report.commits[0].evidence, false)
  assert.equal(report.commits[1].broken, true)
  assert.equal(report.commits[1].unverified, true)
  assert.deepEqual(report.opened, [7])
  assert.deepEqual(report.closed, [9])
  assert.deepEqual(report.merged, [8])
  assert.deepEqual(
    report.attention.map((r) => r.id),
    [2, 3, 4],
  )
  assert.equal(report.attention[0].attempt, 2)
  assert.equal(report.runs, 4)
})

test("promotion requires distinct incident days and unique evidence, not retries", () => {
  const incidents = ["11", "11", "12", "13"].map((d, i) => ({
    rule: "focus-loss",
    day: "2026-12-" + d,
    sha: String(i + 1).repeat(40),
  }))
  const check = (rows) => run(["promote"], null, now, JSON.stringify(rows)).candidates
  assert.deepEqual(check(incidents.slice(0, 3)), [])
  assert.deepEqual(check(incidents), ["focus-loss"])
  assert.deepEqual(check([...incidents.slice(0, 3), { ...incidents[3], sha: incidents[0].sha }]), [])
  assert.throws(() => check([{ ...incidents[0], rule: "../evil" }]))
  assert.throws(() => check([{ ...incidents[0], day: "2026-12-20" }]))
})

test("malformed data and partial API results stop the run", () => {
  for (const args of [
    ["daily", "2026-02-31"],
    ["daily", "2026-12-19"],
    ["bad"],
    ["prs", "extra"],
    ["issues", "; id"],
  ])
    assert.throws(() => run(args, get({}), now))
  assert.throws(() => run(["issues"], get({ issues: [{ ...item, number: "../other" }] })))
  assert.throws(() => run(["prs"], get({ pulls: [{ ...pr(1, "feature", "main"), draft: undefined }] })))
  assert.throws(() => pages("actions/runs", () => '[{"total_count":2,"workflow_runs":[]}]'))
  assert.throws(() => pages("issues", () => "[{}]"))
  assert.throws(
    () =>
      pages("issues", () => {
        throw Error("secret in error")
      }),
    /^Error: GitHub read failed/,
  )
})

test("GitHub adapter pins the host, method and repo and combines all pages", () => {
  const list = pages("pulls?state=open", (bin, args) => {
    assert.equal(bin, "gh")
    assert.deepEqual(args.slice(0, 7), [
      "api",
      "--hostname",
      "github.com",
      "--method",
      "GET",
      "--paginate",
      "--slurp",
    ])
    assert.equal(args.at(-1), "repos/" + repo + "/pulls?state=open&per_page=100")
    return "[[1],[2]]"
  })
  assert.deepEqual(list, [1, 2])
  assert.deepEqual(
    pages("actions/runs?created=1", () => '[{"total_count":1,"workflow_runs":[1]}]'),
    [1],
  )
})

test("operator CLI reads a private ledger from stdin and refuses invalid commands", () => {
  const script = "skills/limo-maintenance/scripts/maintenance.mjs"
  const exec = (cmd, input) =>
    execFileSync(process.execPath, [script, cmd], { input, encoding: "utf8", stdio: "pipe" })
  assert.deepEqual(JSON.parse(exec("promote", "[]")).candidates, [])
  assert.throws(() => exec("delete", ""), /Usage/)
})

test("main stays a root even when used as a PR head, ambiguous parent branches get no inference", () => {
  const pulls = [pr(1, "feature", "main"), pr(2, "main", "feature"), pr(3, "feature", "other")]
  const rows = run(["prs"], get({ pulls })).pulls
  assert.ok(rows.every((row) => row.parent === null))
})

test("empty comment counts skip individual fetches and backfill uses both queue scopes", () => {
  const issue = { ...item, comments: 0 }
  const requests = new Map([
    ["issues?state=open&sort=created&direction=asc", [issue]],
    ["issues?state=closed&since=2026-12-17T16:00:00Z", [{ ...issue, number: 8, state: "closed" }]],
  ])
  const result = run(["issues"], (p) => requests.get(p), now)
  assert.deepEqual(
    result.issues.map((i) => i.number),
    [7, 8],
  )
})

test("daily queries use exact Shanghai boundaries and negative evidence cannot count as verified", () => {
  const start = "2026-12-17T16:00:00Z"
  const end = "2026-12-18T15:59:59Z"
  const change = { sha, commit: { message: "fix: x\n\nNot verified: UI", committer: { date: time } } }
  const requests = new Map([
    ["commits?sha=main&since=" + start + "&until=" + end, [change]],
    ["issues?state=all&since=" + start, []],
    ["actions/runs?created=" + start + ".." + end, []],
  ])
  const report = run(["daily", "2026-12-18"], (p) => requests.get(p), now)
  assert.equal(report.commits[0].evidence, false)
  assert.equal(report.commits[0].unverified, true)
})

test("daily separates negated checks from positive evidence in the same commit", () => {
  const cases = [
    ["Tests not passed", false, true],
    ["Not run on iOS", false, true],
    ["未验证通过", false, true],
    ["Tests passed\nNot run on iOS", true, true],
    ["未测试通过，另一个检查验证通过", true, true],
    ["Tests passed", true, false],
  ]
  const commits = cases.map(([body], i) => ({
    sha: String(i).repeat(40),
    commit: { message: "fix: update\n\n" + body, committer: { date: time } },
  }))
  const report = run(["daily"], get({ commits, issues: [], "actions/runs": [] }), now)
  assert.deepEqual(
    report.commits.map(({ evidence, unverified }) => [evidence, unverified]),
    cases.map(([, evidence, unverified]) => [evidence, unverified]),
  )
})
