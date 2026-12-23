import { expect, it } from "vitest"
import { initial, reduce, current, type Desk } from "./dispatch"

const move = (desk: Desk, id: number, to: string) => reduce(desk, { type: "move", id, to })
const advance = (desk: Desk, id: number) => reduce(desk, { type: "advance", run: current(desk, id)!.id })
const finish = (desk: Desk, id: number) => advance(advance(advance(desk, id), id), id)
const toggle = (desk: Desk, agent: string) => reduce(desk, { type: "power", agent })

it("reserves one slot per connected runtime, freezes disconnected work, and honors manual pause", () => {
  const offline = move(initial, 214, "Echo")
  expect(current(offline, 214)?.state).toBe("Queued")
  const online = toggle(offline, "Echo")
  expect(current(online, 209)?.state).toBe("Running")
  const paused = reduce(online, { type: "pause", run: current(online, 209)!.id })
  expect(current(paused, 214)?.state).toBe("Running")
  const lost = toggle(advance(paused, 214), "Echo")
  expect(current(lost, 214)?.state).toBe("Queued")
  const back = toggle(reduce(lost, { type: "tick" }), "Echo")
  expect(current(back, 209)?.state).toBe("Paused")
  expect(current(back, 214)?.ticks).toBe(10)
  const resume = reduce(back, { type: "resume", run: current(back, 209)!.id })
  expect(current(resume, 209)?.state).toBe("Queued")
  expect(current(finish(resume, 214), 209)?.state).toBe("Running")
})
it("hands off the last checkpoint and isolates stale actions, retry, unassignment and review", () => {
  const old = current(initial, 212)!
  const sent = move(initial, 212, "Echo")
  expect(sent.runs.find((r) => r.id === old.id)?.state).toBe("Handed off")
  expect(current(sent, 212)?.parent).toBe(old.id)
  expect(reduce(sent, { type: "pause", run: old.id })).toBe(sent)
  const back = move(sent, 212, "Unassigned")
  expect(current(back, 212)).toBeUndefined()
  const retry = reduce(initial, { type: "retry", run: current(initial, 207)!.id })
  expect(current(retry, 207)?.id).not.toBe(current(initial, 207)?.id)
  const original = current(initial, 208)!
  const rejected = reduce(initial, { type: "reject", run: original.id })
  expect(reduce(rejected, { type: "approve", run: original.id })).toBe(rejected)
  const revised = finish(finish(rejected, 212), 208)
  const proposal = current(revised, 208)!
  expect(proposal.output).not.toBe(original.output)
  expect(proposal.before).toBe(original.output)
  const approved = reduce(revised, { type: "approve", run: proposal.id })
  expect(current(approved, 208)?.state).toBe("Approved")
  expect(move(approved, 208, "Rook")).toBe(approved)
  expect(current(initial, 208)).toBe(original)
})
it("validates new work and ignores nonexistent destinations", () => {
  const create = (title: string) => reduce(initial, { type: "new", title, project: "Checkout", to: "Echo" })
  expect(create("   ")).toBe(initial)
  expect(create("a".repeat(121))).toBe(initial)
  expect(move(initial, 214, "unknown")).toBe(initial)
  expect(current(create("  Screen reader pass  "), 215)?.state).toBe("Queued")
})
it("starts the next run immediately when the last running job is withdrawn", () => {
  const paused = reduce(initial, { type: "pause", run: 7 })
  const back = move(paused, 211, "Unassigned")
  expect(current(back, 206)?.state).toBe("Running")
})
it("keeps the failed run and its diagnosis intact after reassignment", () => {
  const next = move(initial, 207, "Echo")
  expect(next.runs[4].state).toBe("Failed")
  expect(current(next, 207)?.parent).toBe(5)
  const back = move(initial, 207, "Unassigned")
  expect(back.runs[4].state).toBe("Failed")
  expect(current(back, 207)).toBeUndefined()
})

it("pairs both dictionaries and covers all seeded plans without changing identifiers", async () => {
  const { dictionary, issueTitle, brief, say } = await import("./words")
  expect(Object.keys(dictionary.en)).toEqual(Object.keys(dictionary["zh-CN"]))
  for (const item of initial.issues) {
    expect(issueTitle("zh-CN", item)).toMatch(/[一-鿿]/)
    expect(brief("zh-CN", item)).toMatch(/[一-鿿]/)
  }
  expect(say("zh-CN", "Mica")).toBe("Mica")
})
