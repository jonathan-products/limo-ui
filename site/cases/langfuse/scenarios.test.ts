import { describe, expect, it } from "vitest"
import { summary, traces, type Trace } from "./model"
import { localizedTraces, scenarios } from "./scenarios"

function byId(trace: Trace, id: string) {
  return trace.spans.find((span) => span.id === id)!
}

describe("travel scenarios in English and Simplified Chinese", () => {
  it("matches the English fixture IDs and covers every narrative", () => {
    const ids = traces.map((trace) => trace.id).sort()
    expect(Object.keys(scenarios.en).sort()).toEqual(ids)
    expect(Object.keys(scenarios["zh-CN"]).sort()).toEqual(ids)
    for (const id of ids) {
      const english = scenarios.en[id]
      const chinese = scenarios["zh-CN"][id]
      expect(Object.keys(chinese).sort()).toEqual(Object.keys(english).sort())
      expect(chinese.name).toMatch(/\p{Script=Han}/u)
      expect(chinese.answer).toMatch(/\p{Script=Han}/u)
      if (english.error) expect(chinese.error).toMatch(/\p{Script=Han}/u)
      for (const value of english.answer.match(/\$\d+|\d\d:\d\d/g) ?? [])
        expect(chinese.answer).toContain(value)
    }
  })
  it("preserves prompts, raw observations, timings, metrics and tool identifiers", () => {
    const original = structuredClone(traces)
    const translated = localizedTraces("zh-CN")
    expect(localizedTraces("en")).toBe(traces)
    expect(localizedTraces("zh-CN")).toBe(translated)
    expect(summary(translated)).toEqual(summary(original))
    for (const [index, trace] of translated.entries()) {
      const source = original[index]
      expect(trace).toEqual({ ...source, name: scenarios["zh-CN"][trace.id].name, spans: trace.spans })
      expect(trace.spans).toHaveLength(source.spans.length)
      expect(byId(trace, "root").input).toBe(byId(source, "root").input)
      expect(byId(trace, "plan").input).toBe(byId(source, "plan").input)
      for (const [i, span] of trace.spans.entries()) {
        const raw = source.spans[i]
        const metrics = ({ name, input, output, error, ...rest }: typeof raw) => rest
        expect(metrics(span)).toEqual(metrics(raw))
        if (span.kind === "Tool") {
          expect(span.name).toBe(raw.name)
          expect(span.input).toBe(raw.input)
          expect(span.output).toBe(raw.output)
        } else expect(span.name).toMatch(/\p{Script=Han}/u)
      }
    }
    expect(traces).toEqual(original)
  })
  it("keeps translated planning, verification, errors and final responses consistent", () => {
    const localized = localizedTraces("zh-CN")
    expect(localized[0].name).toBe("规划海岛接驳")
    expect(localized[1].name).toBe(localized[0].name)
    expect(byId(localized[0], "lookup").error).toContain("渡轮班次查询超时")
    for (const trace of localized) {
      const { root, plan, gather, dispatch, lookup, context, verify, compose } = Object.fromEntries(
        trace.spans.map((s) => [s.id, s]),
      )
      expect(root.name).toBe(trace.name)
      expect(plan.output).toMatch(/并行/)
      expect(plan.output).toContain(lookup.name)
      expect(plan.output).toContain(context.name)
      expect(gather.input).toBe(plan.output)
      expect(dispatch.input).toBe(plan.output)
      expect(JSON.parse(dispatch.output)).toEqual([JSON.parse(lookup.output), JSON.parse(context.output)])
      expect(verify.input).toBe(dispatch.output)
      expect(verify.output).toMatch(/\p{Script=Han}/u)
      expect(gather.output).toBe(verify.output)
      if (trace.status === "Error") expect(lookup.error).toBe(verify.output)
      else expect(lookup.error).toBeUndefined()
      expect(compose.input).toBe([root.input, verify.output, dispatch.output].join("\n\n"))
      expect(compose.output).toBe(root.output)
      expect(root.output).toBe(scenarios["zh-CN"][trace.id].answer)
    }
  })
})
