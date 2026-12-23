import { it, expect } from "vitest"
import {
  boot,
  reduce,
  status,
  cpu,
  runtimeCopy,
  linesFor,
  turnsFor,
  spansFor,
  host,
  type State,
  type Action,
} from "./runtime"

const tick = (s: State, n = 1): State => (n ? tick(reduce(s, { type: "tick" }), n - 1) : s)
const apply = (s: State, ...actions: Action[]) => actions.reduce(reduce, s)
const start = (remote: boolean, fail = false): Action => ({
  type: "launch",
  kind: "fare",
  remote,
  model: "Swift",
  fail,
})

it("runs identical patches concurrently and reconnects only interrupted agents", () => {
  const s = apply(boot(), start(false), start(true), start(true), { type: "run", id: 6 })
  const offline = tick(reduce(tick(s, 2), { type: "network" }), 4)
  expect(offline.tasks.map((t) => t.seconds)).toEqual([12, 5, 12, 6, 2, 0])
  expect(status(offline.tasks[4], false)).toBe("Offline")
  expect(cpu(offline.tasks[4], false)).toBe(0)
  expect(cpu(offline.tasks[3], false)).toBeGreaterThan(0)
  expect(
    apply(offline, start(true), { type: "run", id: 5 }, { type: "terminal", id: 5, text: "check" }),
  ).toEqual(offline)
  const up = tick(reduce(offline, { type: "network" }), 2)
  expect(up.tasks.map((t) => t.seconds)).toEqual([12, 5, 12, 8, 4, 0])
  expect(up.tasks[4].branch).not.toBe(up.tasks[3].branch)
})
it("preserves error evidence and only reruns checks on retry", () => {
  const s = tick(apply(boot(), start(false, true)), 12)
  const failed = s.tasks[3]
  expect(failed.phase).toBe("Failed")
  const done = tick(reduce(s, { type: "run", id: 4 }), 3)
  expect(done.tasks[3].phase).toBe("Complete")
  expect(done.tasks[3].lines).toEqual(expect.arrayContaining(failed.lines))
  expect(done.tasks[3].spans.map((t) => t.status)).toEqual([
    "complete",
    "complete",
    "complete",
    "error",
    "complete",
  ])
  expect(reduce(done, { type: "run", id: 4 }).tasks[3].seconds).toBe(0)
})
it("keeps both drafts, the active pane and evidence private to their worktree", () => {
  const s = apply(
    boot(),
    {
      type: "patch",
      id: 1,
      change: { draft: "hello", command: "sta", file: 1, view: "diff", pane: "terminal" },
    },
    { type: "choose", id: 2 },
    { type: "chat", id: 2, text: "What changed?" },
    { type: "choose", id: 1 },
  )
  expect(s.tasks[0]).toMatchObject({ draft: "hello", command: "sta", file: 1, pane: "terminal" })
  expect(s.tasks[1].lines.at(-1)?.text).toContain("route")
  expect(s.tasks[0].lines).toEqual(boot().tasks[0].lines)
})
it("treats unknown commands as inert text and gates failed or incomplete reports", () => {
  let s = boot()
  for (const text of ["check; restart", "status && run", "__proto__", "help\ncheck"]) {
    s = reduce(s, { type: "terminal", id: 1, text })
    expect(s.tasks[0].lines.at(-1)?.tone).toBe("error")
    expect(s.tasks[0].phase).toBe("Complete")
  }
  for (const id of [1, 2, 3])
    for (const text of ["help", "status", "files", "check"]) {
      s = reduce(s, { type: "terminal", id, text })
      expect(s.tasks[id - 1].lines.at(-1)?.text).toBeTruthy()
    }
  for (const text of ["test", "status", "what?", "a".repeat(600)]) {
    s = reduce(s, { type: "chat", id: 1, text })
  }
  expect(s.tasks[0].turns.at(-1)?.answer).toContain("500")
})
it("keeps the clock consistent with the completed steps after a retry", () => {
  const state = tick(reduce(boot(), { type: "run", id: 3 }), 3)
  const report = reduce(state, { type: "terminal", id: 3, text: "status" }).tasks[2]
  expect(report.lines.at(-1)?.text).toContain("15s")
})

it("keeps runtime message keys in sync across both locales, including every ticket", () => {
  function keys(value: unknown): unknown {
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, keys(v)]))
    }
    expect(value).toEqual(expect.any(String))
    expect(value).not.toBe("")
    return typeof value
  }
  expect(keys(runtimeCopy("zh-CN"))).toEqual(keys(runtimeCopy("en")))
  expect(runtimeCopy().tickets.fare.title).toBe("Bike fares")
  expect(runtimeCopy("zh-CN").tickets.fare.title).toBe("自行车票价")
})

it("renders the whole retained history in either language without rewriting machine IDs or user input", () => {
  const question = "Please check tests for fix/boarding-3"
  const unsupported = "status && whoami"
  const failed = apply(
    boot(),
    { type: "chat", id: 3, text: question },
    { type: "terminal", id: 3, text: "status" },
    { type: "terminal", id: 3, text: unsupported },
    { type: "run", id: 3 },
  )
  const recovered = tick(failed, 3)
  const task = apply(recovered, { type: "chat", id: 3, text: "测试结果？" }).tasks[2]
  const original = structuredClone(task)
  const zh = runtimeCopy("zh-CN")
  expect(host(task, "zh-CN")).toBe("本地 Mac")
  expect(host(recovered.tasks[1], "zh-CN")).toBe("Cloud 01")
  expect(turnsFor(task, "zh-CN")[0]).toEqual({ question, answer: zh.failure })
  expect(turnsFor(task, "en")[0].answer).toBe(runtimeCopy().failure)
  expect(turnsFor(task, "zh-CN")[1].answer).toContain("检查通过")
  const logs = linesFor(task, "zh-CN").map((line) => line.text)
  expect(logs).toContain("fix/boarding-3 · 本地 Mac · Atlas · 失败 · 12秒")
  expect(logs).toContain(unsupported)
  expect(logs).toContain("不支持此命令。输入 help 查看可用命令。未执行任何操作。")
  expect(logs.join("\n")).toContain(zh.tickets.boarding.prompt)
  expect(linesFor(task, "en").at(-1)?.text).toContain("Checks passed")
  const spans = spansFor(task, "zh-CN")
  expect(spans[3].details).toBe(zh.failure)
  expect(spans[4].details).toContain("检查通过")
  expect(spans.map((s) => s.id)).toEqual(spansFor(task, "en").map((s) => s.id))
  expect(task).toEqual(original)
})
