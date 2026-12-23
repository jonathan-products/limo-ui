import { describe, expect, it } from "vitest"
import type { FlameSpan } from "@limo-ui/react"
import { filterTraces, flame, summary, traces } from "./model"

describe("Lumen's local travel requests", () => {
  it("pairs an anomalous transfer with a healthy baseline for the same input", () => {
    expect(traces).toHaveLength(10)
    expect(new Set(traces.map((t) => t.id)).size).toBe(traces.length)
    const [slow, baseline] = traces
    expect(slow.spans[0].input).toBe(baseline.spans[0].input)
    expect(slow.spans[0].output).not.toBe(baseline.spans[0].output)
    expect(slow.status).toBe("Error")
    expect(baseline.status).toBe("Success")
    expect(slow.duration).toBe(8420)
    expect(slow.spans.find((s) => s.error)?.name).toBe("ferry.lookup")
    expect(slow.spans.find((s) => s.id === "compose")?.cost).toBeCloseTo((18240 * 9 + 780 * 36) / 1e6, 6)
    for (const row of traces.slice(1)) {
      expect(row.duration).toBeLessThan(slow.duration)
      expect(row.cost).toBeLessThan(slow.cost)
    }
  })
  it("derives charges and token usage only from model observations", () => {
    expect(traces.length).toBeGreaterThan(0)
    for (const row of traces) {
      const models = row.spans.filter((s) => s.kind === "Model")
      expect(models.length).toBe(2)
      expect(row.cost).toBeCloseTo(
        models.reduce((acc, s) => acc + s.cost, 0),
        6,
      )
      expect(row.tokens).toBe(models.reduce((acc, s) => acc + s.inputTokens + s.outputTokens, 0))
      expect(row.duration).toBe(row.spans[0].duration)
      expect(row.status === "Error").toBe(row.spans.some((s) => !!s.error))
      for (const span of row.spans) {
        expect(span.input.length).toBeGreaterThan(0)
        expect(span.output.length).toBeGreaterThan(0)
        if (span.kind === "Tool") {
          expect(JSON.parse(span.input)).toBeTypeOf("object")
          expect(JSON.parse(span.output)).toBeTypeOf("object")
        }
      }
    }
  })
  it("keeps overlapping tools inside their parents and aligns the full flame tree", () => {
    function flatten(items: readonly FlameSpan[]): FlameSpan[] {
      return items.flatMap((span) => [span, ...flatten(span.children ?? [])])
    }
    expect(traces).not.toHaveLength(0)
    for (const trace of traces) {
      const graph = flame(trace)
      expect(graph).toHaveLength(1)
      const flat = flatten(graph)
      expect(flat).toHaveLength(trace.spans.length)
      expect(new Set(flat.map((s) => s.id)).size).toBe(flat.length)
      for (const span of trace.spans) {
        const node = flat.find((s) => s.id === span.id)!
        expect(node.start).toBe(span.start)
        expect(node.duration).toBe(span.duration)
        if (span.error) expect(node.label).toContain("Error")
        if (!span.parentId) continue
        const parent = flat.find((s) => s.id === span.parentId)!
        expect(parent.children).toContain(node)
        expect(node.start).toBeGreaterThanOrEqual(parent.start)
        expect(node.start + node.duration).toBeLessThanOrEqual(parent.start + parent.duration)
      }
      const [a, b] = trace.spans.filter((s) => s.kind === "Tool")
      expect(b.start).toBeLessThan(a.start + a.duration)
    }
  })
  it("calculates nearest-rank P95 and handles empty results without NaN", () => {
    expect(summary([])).toEqual({ cost: 0, tokens: 0, errors: 0, p95: 0 })
    const rows = Array.from({ length: 20 }, (_, i) => ({ ...traces[0], duration: 20 - i }))
    expect(summary(rows).p95).toBe(19)
    expect(rows[0].duration).toBe(20)
    expect(summary(traces).errors).toBe(2)
    expect(summary(traces.slice(0, 1)).tokens).toBe(traces[0].tokens)
    expect(summary(traces.slice(0, 1)).cost).toBe(traces[0].cost)
  })
  it("normalizes search across IDs, tool results, errors, prompts and model IDs", () => {
    expect(filterTraces(" TR_8e4C ", [], {})).toEqual([traces[0]])
    expect(filterTraces("FERRY.LOOKUP", [], {})).toEqual(traces.slice(0, 2))
    expect(filterTraces("atlas-pro", [], {})).toContain(traces[0])
    expect(filterTraces("timed out", [], {})).toEqual([traces[0]])
    expect(filterTraces(traces[0].spans[0].input, [], {})).toEqual(traces.slice(0, 2))
    expect(filterTraces(traces[1].spans[0].output, [], {})).toEqual([traces[1]])
    expect(filterTraces("not-a-real-request", [], {})).toHaveLength(0)
  })
  it("combines rules and handles negative matches across all calls in a trace", () => {
    const rules = [
      { field: "name", operator: "contains", value: "Island" },
      { field: "status", operator: "equals", value: "error" },
      { field: "tool", operator: "equals", value: "ferry.lookup" },
      { field: "model", operator: "equals", value: "ATLAS-PRO" },
      { field: "rating", operator: "equals", value: "Poor" },
    ] as const
    expect(filterTraces("", rules, { tr_8e4c: "Poor" })).toEqual([traces[0]])
    expect(filterTraces("", rules, {})).toEqual([])
    expect(
      filterTraces("", [{ field: "tool", operator: "not-equals", value: "ferry.lookup" }], {}),
    ).toEqual(traces.slice(2))
    expect(
      filterTraces("", [{ field: "rating", operator: "equals", value: "Unrated" }], { tr_8e4c: "Good" }),
    ).toEqual(traces.slice(1))
    expect(filterTraces("", [{ field: "name", operator: "equals", value: " " }], {})).toEqual(traces)
    expect(filterTraces("", [{ field: "constructor", operator: "not-equals", value: "x" }], {})).toEqual([])
  })
})
