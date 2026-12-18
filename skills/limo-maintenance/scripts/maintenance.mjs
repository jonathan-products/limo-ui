import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

const repository = "jonathan-products/limo-ui"
const dayMs = 86400000
const usage =
  "Usage: npm run maintenance -- prs | issues [YYYY-MM-DD] | daily [YYYY-MM-DD] | promote < incidents.json"

function requireValue(ok, message = "Invalid maintenance input") {
  if (!ok) throw new Error(message)
}

export function pages(endpoint, exec = execFileSync) {
  const path =
    "repos/" + repository + "/" + endpoint + (endpoint.includes("?") ? "&" : "?") + "per_page=100"
  const args = ["api", "--hostname", "github.com", "--method", "GET", "--paginate", "--slurp", path]
  let response
  try {
    response = JSON.parse(
      exec("gh", args, { encoding: "utf8", stdio: "pipe", timeout: 90000, maxBuffer: 64 << 20 }),
    )
  } catch {
    throw new Error(
      "GitHub read failed for " + endpoint.split("?")[0] + ". Check gh authentication and quota.",
    )
  }
  requireValue(Array.isArray(response) && response.length > 0, "No API pages")
  if (endpoint.startsWith("actions/runs")) {
    requireValue(response.every((p) => Array.isArray(p.workflow_runs)))
    const runs = response.flatMap((p) => p.workflow_runs)
    requireValue(runs.length === response[0].total_count, "Incomplete Actions results")
    return runs
  }
  requireValue(response.every(Array.isArray), "Invalid API page")
  return response.flat()
}

function number(value) {
  requireValue(Number.isSafeInteger(value) && value > 0)
  return value
}

function hash(value) {
  requireValue(typeof value === "string" && /^[0-9a-f]{40}$/.test(value))
  return value
}

function timestamp(value) {
  requireValue(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) &&
      Number.isFinite(Date.parse(value)),
  )
  return value
}

function windowFor(day) {
  requireValue(typeof day === "string" && /^20\d\d-\d\d-\d\d$/.test(day))
  const midnight = Date.parse(day + "T00:00:00Z")
  requireValue(Number.isFinite(midnight) && new Date(midnight).toISOString().startsWith(day))
  const begin = midnight - 8 * 3600000
  const iso = (t) => new Date(t).toISOString().replace(".000Z", "Z")
  return { since: iso(begin), until: iso(begin + dayMs - 1000) }
}

function pullQueue(get) {
  const pulls = get("pulls?state=open&sort=created&direction=asc")
  const own = (p) => p.head.repo?.full_name === repository
  const rows = pulls.map((p) => {
    requireValue(typeof p.draft === "boolean" && p.base.repo?.full_name === repository)
    requireValue([p.head.ref, p.base.ref].every((s) => typeof s === "string" && s.length > 0))
    const parents =
      p.base.ref === "main" ? [] : pulls.filter((other) => own(other) && other.head.ref === p.base.ref)
    const parent = parents.length === 1 ? parents[0] : null
    const route = !own(p)
      ? "external"
      : p.draft
        ? "draft"
        : p.base.ref === "main"
          ? "review"
          : "verify-base"
    return {
      number: number(p.number),
      head: hash(p.head.sha),
      base: hash(p.base.sha),
      updated: timestamp(p.updated_at),
      draft: p.draft,
      parent: parent?.number ?? null,
      route,
    }
  })
  return { pulls: order(rows) }
}

function order(rows) {
  if (!rows.length) return []
  const ready = rows.filter((row) => !rows.some((r) => r.number === row.parent))
  requireValue(ready.length, "PR dependency cycle. Recheck the bases.")
  return ready.concat(order(rows.filter((row) => !ready.includes(row))))
}

function patchHint(text) {
  return /diff --git |\x60{3}(diff|patch)|github\.com\/[^/\s]+\/[^/\s]+\/(compare|tree|commit)\/|\.(patch|diff)\b/i.test(
    text,
  )
}

function issueRow(issue, get) {
  const id = number(issue.number)
  const comments = issue.comments === 0 ? [] : get("issues/" + id + "/comments")
  requireValue(["open", "closed"].includes(issue.state))
  return {
    number: id,
    state: issue.state,
    updated: timestamp(issue.updated_at),
    patch: [issue, ...comments].some((i) => patchHint(i.body ?? "")),
    comments: comments.map((c) => [number(c.id), timestamp(c.updated_at)]),
  }
}

function issueQueue(get, since) {
  const open = get("issues?state=open&sort=created&direction=asc")
  const recent = get("issues?state=closed&since=" + since)
  const distinct = new Map([...open, ...recent].filter((i) => !i.pull_request).map((i) => [i.number, i]))
  const issues = Array.from(distinct.values(), (i) => issueRow(i, get))
  return {
    since,
    issues: issues.toSorted((a, b) => Number(b.patch) - Number(a.patch) || a.number - b.number),
  }
}

function evidence({ sha, commit }) {
  const [title, ...lines] = commit.message.split("\n")
  const body = lines.join("\n")
  const negated = /\bnot[ \t]+(?:tried|run|ran|verified|pass(?:ed)?)\b|未(?:验证|测试)/gi
  const remaining = body.replace(negated, " ")
  return {
    sha: hash(sha),
    followUp: /^(?:fix|revert)\b/i.test(title),
    evidence: /\b(?:verified|ran|passed|run on|tests? pass)\b|验证通过|测试通过/i.test(remaining),
    broken: /broken by hand|break check|故意破坏/i.test(body),
    unverified: remaining !== body,
  }
}

function daily(get, day) {
  const { since, until } = windowFor(day)
  const inDay = (t) => t != null && timestamp(t) >= since && t <= until
  const commits = get("commits?sha=main&since=" + since + "&until=" + until)
  const issues = get("issues?state=all&since=" + since)
  const runs = get("actions/runs?created=" + since + ".." + until).filter((r) => inDay(r.created_at))
  const ids = (predicate) => issues.filter(predicate).map((i) => number(i.number))
  return {
    day,
    since,
    until,
    commits: commits.filter((c) => inDay(c.commit.committer.date)).map(evidence),
    opened: ids((i) => !i.pull_request && inDay(i.created_at)),
    closed: ids((i) => !i.pull_request && inDay(i.closed_at)),
    merged: ids((i) => inDay(i.pull_request?.merged_at)),
    runs: runs.length,
    attention: runs
      .filter((r) => r.conclusion !== "success")
      .map((r) => ({
        id: number(r.id),
        attempt: number(r.run_attempt),
        sha: hash(r.head_sha),
        conclusion: r.conclusion,
      })),
  }
}

function promote(input, today) {
  const events = JSON.parse(input)
  requireValue(Array.isArray(events))
  for (const { rule, day, sha } of events) {
    requireValue(typeof rule === "string" && /^[a-z][a-z0-9-]{1,63}$/.test(rule))
    windowFor(day)
    requireValue(day < today)
    hash(sha)
  }
  const byRule = Map.groupBy(
    events.toSorted((a, b) => a.day.localeCompare(b.day)),
    (e) => e.rule,
  )
  const candidates = Array.from(byRule)
    .filter(([, items]) => {
      const unique = Map.groupBy(items, (e) => e.sha)
      return new Set(Array.from(unique.values(), (list) => list[0].day)).size >= 3
    })
    .map(([rule]) => rule)
  return { candidates }
}

export function run(args, get = pages, now = new Date(), input) {
  const local = now.getTime() + 8 * 3600000
  const date = (time) => new Date(time).toISOString().slice(0, 10)
  const today = date(local)
  const [mode, day = date(local - dayMs)] = args
  requireValue(args.length <= 2, usage)
  if (mode === "prs" && args.length === 1) return pullQueue(get)
  if (mode === "promote" && args.length === 1) return promote(input ?? readFileSync(0, "utf8"), today)
  if (mode === "issues" && day <= today) return issueQueue(get, windowFor(day).since)
  if (mode === "daily" && day < today) return daily(get, day)
  throw new Error(usage)
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(run(process.argv.slice(2)), null, 2))
  } catch (error) {
    console.error(
      error instanceof SyntaxError || error instanceof TypeError
        ? "Invalid maintenance data"
        : error.message,
    )
    process.exitCode = 1
  }
}
