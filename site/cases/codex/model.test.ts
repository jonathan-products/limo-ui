import { describe, expect, it } from "vitest"
import { transpileModule } from "typescript"
import { createJob, issues, proposal, transition, type Command, type Issue, type Job } from "./model"

function run(issue: Issue, job: Job, ...commands: Command[]) {
  return commands.reduce((current, command) => transition(issue, current, command), job)
}

const [cart, coupon] = issues

describe("local review workflow", () => {
  it("shows syntactically valid TypeScript for all file snapshots without running it", () => {
    for (const file of issues.flatMap((issue) => issue.files)) {
      for (const text of [file.before, file.after, file.revised]) {
        const result = transpileModule(text, { fileName: file.path, reportDiagnostics: true })
        expect(
          result.diagnostics?.map((d) => d.messageText),
          file.path,
        ).toEqual([])
      }
    }
  })

  it("preserves the initial tree until a complete plan is approved", () => {
    const first = createJob(cart)
    expect(run(cart, first, "approve", "tick")).toBe(first)
    const running = transition(cart, first, "start")
    expect(running.phase).toBe("running")
    expect(run(cart, running, "approve", "start")).toBe(running)
    const reading = transition(cart, running, "tick")
    expect(reading.step).toBe(1)
    const paused = transition(cart, reading, "pause")
    expect(paused.phase).toBe("paused")
    expect(run(cart, paused, "tick", "start", "approve", "reject", "retry")).toBe(paused)
    const ready = run(cart, paused, "resume", "tick", "tick")
    expect(ready).toEqual(createJob(cart, true))
    expect(ready.history).toHaveLength(3)
    expect(ready.tree).toBe(first.tree)
    expect(run(cart, ready, "pause", "tick")).toBe(ready)
    expect(transition(coupon, ready, "approve")).toBe(ready)
    expect(first.phase).toBe("idle")
    expect(transition(cart, ready, "reset")).toEqual(first)
  })

  it("does not overwrite a rejection or modify the tree when rerunning a revision", () => {
    const ready = createJob(cart, true)
    const rejected = transition(cart, ready, "reject")
    expect(rejected.phase).toBe("rejected")
    expect(run(cart, rejected, "approve", "tick", "resume")).toBe(rejected)
    const updated = run(cart, rejected, "revise", "tick", "tick", "tick")
    expect(updated.revision).toBe(2)
    const next = run(cart, updated, "reject", "revise", "tick", "tick", "tick")
    expect(next.phase).toBe("review")
    expect(next.tree).toBe(ready.tree)
    expect(next.revision).toBe(2)
    expect(next.history.at(-1)?.detail).toMatch(/unchanged/i)
    expect(transition(cart, next, "approve").phase).toBe("testing")
  })

  it("retains a bounded run history and enough information to inspect the latest attempt", () => {
    let job = createJob(cart, true)
    for (let i = 0; i < 12; i++) job = run(cart, job, "reject", "revise", "tick", "tick", "tick")
    expect(job.history.length).toBeLessThanOrEqual(24)
    expect(job.history.at(-1)?.detail).toMatch(/unchanged/i)
  })

  it("fails the first coupon fixture read and retries against the applied tree", () => {
    const failed = run(coupon, createJob(coupon, true), "approve", "tick")
    expect(failed.phase).toBe("failed")
    expect(failed.history.at(-1)?.status).toBe("error")
    expect(failed.history.at(-1)?.detail).toMatch(/fixture/i)
    expect(run(coupon, failed, "tick", "approve", "revise")).toBe(failed)
    const passed = run(coupon, failed, "retry", "tick")
    expect(passed.phase).toBe("passed")
    expect(passed.tree).toBe(failed.tree)
    expect(passed.history.at(-1)?.status).toBe("complete")
  })

  it("detects a broken in-memory file without executing its contents", () => {
    const testing = transition(cart, createJob(cart, true), "approve")
    const path = cart.files[0].path
    const changed = { ...testing, tree: { ...testing.tree, [path]: cart.files[0].before } }
    const failed = transition(cart, changed, "tick")
    expect(failed.phase).toBe("failed")
    expect(failed.history.at(-1)?.detail).toContain(path)
    expect(run(cart, failed, "retry", "tick").phase).toBe("failed")
  })

  it.each(issues)("applies exactly the reviewed files in #$id", (issue) => {
    const ready = createJob(issue, true)
    const revised = run(issue, ready, "reject", "revise", "tick", "tick", "tick")
    for (const job of [ready, revised]) {
      const testing = transition(issue, job, "approve")
      expect(testing.phase).toBe("testing")
      expect(transition(issue, testing, "approve")).toBe(testing)
      for (const file of issue.files) {
        expect(file.after).not.toEqual(file.before)
        expect(file.revised).not.toEqual(file.after)
        expect(ready.tree[file.path]).toBe(file.before)
        expect(testing.tree[file.path]).toBe(job === ready ? file.after : file.revised)
        expect(testing.tree[file.path]).toBe(proposal(file, job.revision))
      }
      const result = run(issue, testing, "tick", "retry", "tick")
      expect(result.phase).toBe("passed")
      expect(transition(issue, result, "reset")).toEqual(createJob(issue))
    }
  })
})
