type ReviewFile = { path: string; before: string; after: string; revised: string }

export type Issue = {
  id: string
  title: string
  branch: string
  context: string
  expected: string
  author: string
  age: string
  files: ReviewFile[]
}

function source(
  name: string,
  head: string[],
  original: string[],
  fix: string[],
  revision: string[],
): ReviewFile {
  const body = (lines: string[]) => [...head, ...lines, "}"].join("\n")
  return { path: "src/" + name + ".ts", before: body(original), after: body(fix), revised: body(revision) }
}

function tests(name: string, method: string, base: string, regression: string, edge: string): ReviewFile {
  const head = [
    'import { expect, test } from "vitest"',
    "import { " + method + ' } from "../src/' + name + '"',
    "",
    'test("' + method + '", () => {',
    "  " + base,
  ]
  const add = (cases: string[]) => [...head, ...cases.map((line) => "  " + line), "})"].join("\n")
  return {
    path: "tests/" + name + ".test.ts",
    before: add([]),
    after: add([regression]),
    revised: add([regression, edge]),
  }
}

export const issues: Issue[] = [
  {
    id: "142",
    title: "Preserve zero in cart totals",
    branch: "fix/cart-totals",
    author: "Mira Chen",
    age: "8m",
    context:
      "A fully discounted item shows its original price in the cart. Set the sale price to zero to reproduce.",
    expected:
      "Keep zero as a valid price. Fall back to the list price only when the sale price is missing.",
    files: [
      source(
        "totals",
        [
          "type Item = {",
          "  price: number",
          "  sale?: number | null",
          "}",
          "",
          "export function total(items: Item[]) {",
        ],
        ["  return items.reduce((sum, item) =>", "    sum + (item.sale || item.price), 0)"],
        [
          "  return items.reduce((sum, item) => {",
          "    const price = item.sale ?? item.price",
          "    return sum + price",
          "  }, 0)",
        ],
        [
          "  let sum = 0",
          "  for (const { sale, price } of items) {",
          "    sum += sale ?? price",
          "  }",
          "  return sum",
        ],
      ),
      tests(
        "totals",
        "total",
        "expect(total([{ price: 9 }])).toBe(9)",
        "expect(total([{ price: 9, sale: 0 }])).toBe(0)",
        "expect(total([{ price: 9, sale: null }])).toBe(9)",
      ),
    ],
  },
  {
    id: "139",
    title: "Trim coupon codes",
    branch: "fix/coupon-spaces",
    author: "Noah Bell",
    age: "26m",
    context: "Pasting a coupon from an email leaves trailing spaces, so checkout rejects a valid code.",
    expected: "Strip whitespace from both ends and preserve the original characters inside the code.",
    files: [
      source(
        "coupon",
        ['const codes = ["SAVE5", "SHIP"]', "", "export function valid(code: string) {"],
        ["  return codes.includes(code)"],
        ["  const clean = code.trim()", "  return codes.includes(clean)"],
        ["  return codes.includes(code.trim())"],
      ),
      tests(
        "coupon",
        "valid",
        'expect(valid("SHIP")).toBe(true)',
        'expect(valid(" SAVE5 ")).toBe(true)',
        'expect(valid("SA VE5")).toBe(false)',
      ),
    ],
  },
  {
    id: "137",
    title: "Exclude archived products",
    branch: "fix/catalog-count",
    author: "Ivy Park",
    age: "1h",
    context:
      "The catalog badge still counts products moved to the archive. Archive the last product to see a count of one.",
    expected: "Count only active products, including older records without an archive flag.",
    files: [
      source(
        "catalog",
        ["type Product = { archived?: boolean }", "", "export function count(list: Product[]) {"],
        ["  return list.length"],
        ["  const active = list.filter(p => !p.archived)", "  return active.length"],
        ["  return list.reduce((n, product) => {", "    return product.archived ? n : n + 1", "  }, 0)"],
      ),
      tests(
        "catalog",
        "count",
        "expect(count([{}])).toBe(1)",
        "expect(count([{ archived: true }])).toBe(0)",
        "expect(count([{ archived: false }])).toBe(1)",
      ),
    ],
  },
  {
    id: "131",
    title: "Keep order IDs in exports",
    branch: "fix/export-ids",
    author: "Theo West",
    age: "3h",
    context:
      "Exporting an order with ID 0042 drops both leading zeros. The resulting file cannot be matched to the original order.",
    expected: "Write the original string ID, preserving leading zeros and letters.",
    files: [
      source(
        "export",
        ["type Order = { id: string }", "", "export function ids(rows: Order[]) {"],
        ["  return rows.map(row => String(+row.id))"],
        ["  return rows.map(row => row.id)"],
        ["  return rows.map(({ id }) => id)"],
      ),
      tests(
        "export",
        "ids",
        "expect(ids([])).toEqual([])",
        'expect(ids([{ id: "0042" }])).toEqual(["0042"])',
        'expect(ids([{ id: "A7" }])).toEqual(["A7"])',
      ),
    ],
  },
]

export function proposal(file: ReviewFile, revision: number) {
  return revision === 1 ? file.after : file.revised
}

type Event = { name: string; detail: string; status: "complete" | "error"; durationMs: number }
export type Job = {
  issueId: string
  phase: "idle" | "running" | "paused" | "review" | "rejected" | "testing" | "failed" | "passed"
  step: number
  revision: number
  tree: Record<string, string>
  history: Event[]
  rechecking: boolean
  retried: boolean
}
export type Command =
  "start" | "tick" | "pause" | "resume" | "approve" | "reject" | "revise" | "retry" | "reset"

export function createJob(issue: Issue, ready = false): Job {
  const job: Job = {
    issueId: issue.id,
    phase: "idle",
    step: 0,
    revision: 1,
    tree: Object.fromEntries(issue.files.map((file) => [file.path, file.before])),
    history: [],
    rechecking: false,
    retried: false,
  }
  if (!ready) return job
  const commands: Command[] = ["start", "tick", "tick", "tick"]
  return commands.reduce((state, command) => transition(issue, state, command), job)
}

function record(
  job: Job,
  name: string,
  detail: string,
  durationMs: number,
  status: Event["status"] = "complete",
): Job {
  return { ...job, history: [...job.history.slice(-23), { name, detail, status, durationMs }] }
}

function advance(issue: Issue, job: Job): Job {
  const next = { ...job, step: job.step + 1 }
  if (job.step === 0) {
    return record(next, "Read files", issue.files.map((file) => file.path).join(" · "), 320)
  }
  if (job.step === 1) {
    return record(next, "Reproduce issue", issue.context, 680)
  }
  const detail = job.rechecking
    ? "Revision 2 is unchanged. The same patch is ready for another review."
    : job.revision === 1
      ? issue.expected
      : "Changed the implementation and added another edge case in " + issue.files[1].path + "."
  return record({ ...next, phase: "review" }, "Prepare patch", detail, 920)
}

function check(issue: Issue, job: Job): Job {
  const mismatch = issue.files.find((file) => job.tree[file.path] !== proposal(file, job.revision))
  if (mismatch)
    return record(
      { ...job, phase: "failed" },
      "Verify files",
      mismatch.path + " differs from the approved patch.",
      180,
      "error",
    )
  if (issue.id === "139" && !job.retried) {
    return record(
      { ...job, phase: "failed" },
      "Run tests",
      "Coupon fixture unavailable. Retry to reload the local fixture.",
      440,
      "error",
    )
  }
  return record(
    { ...job, phase: "passed" },
    "Run tests",
    issue.files[1].path + " · Source and regression checks match the approved revision.",
    840,
  )
}

function review(issue: Issue, job: Job, command: Command): Job {
  if (command === "reject")
    return record({ ...job, phase: "rejected" }, "Reject patch", "No files were written.", 0)
  if (command !== "approve") return job
  const tree = Object.fromEntries(issue.files.map((file) => [file.path, proposal(file, job.revision)]))
  return record(
    { ...job, tree, phase: "testing" },
    "Apply patch",
    "Applied revision " + job.revision + " to both local files.",
    120,
  )
}

export function transition(issue: Issue, job: Job, command: Command): Job {
  if (issue.id !== job.issueId) return job
  if (command === "reset") return createJob(issue)
  switch (job.phase) {
    case "idle":
      if (command === "start") return { ...job, phase: "running" }
      break
    case "running":
      if (command === "tick") return advance(issue, job)
      if (command === "pause") return { ...job, phase: "paused" }
      break
    case "paused":
      if (command === "resume") return { ...job, phase: "running" }
      break
    case "review":
      return review(issue, job, command)
    case "rejected":
      if (command === "revise")
        return { ...job, phase: "running", step: 0, revision: 2, rechecking: job.revision === 2 }
      break
    case "testing":
      if (command === "tick") return check(issue, job)
      break
    case "failed":
      if (command === "retry") return { ...job, phase: "testing", retried: true }
      break
  }
  return job
}
