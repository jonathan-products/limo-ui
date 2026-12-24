import { describe, it, expect } from "vitest"
import {
  split,
  defaults,
  terms,
  indexDoc,
  search,
  settings,
  library,
  compare,
  source,
  validate,
} from "./indexing"
import { words } from "./words"
describe("index", () => {
  it("honors Unicode boundaries, paragraphs, overlap and line splits", () => {
    const text = "AB😀CD\n\nHIJ"
    expect(split(text, { ...defaults, size: 3, overlap: 1 }).map((c) => c.text)).toEqual([
      "AB😀",
      "😀CD",
      "HIJ",
    ])
    expect(split("one\ntwo", { ...defaults, separator: "line" })).toHaveLength(2)
    expect(split("one\ntwo", defaults)).toHaveLength(1)
    expect(split("a", { ...defaults, overlap: defaults.size })).toEqual([])
  })
  it("validates user data and rejects unretrievable or costly documents", () => {
    const d = source(words.en, "new")
    expect(validate({ ...d, name: " " }, [])).toBe("missingName")
    expect(validate({ ...d, text: " " }, [])).toBe("missingText")
    expect(validate(d, [indexDoc({ ...d, id: "x" })])).toBe("duplicate")
    expect(indexDoc({ ...d, text: ":::" }).failure).toBe("notText")
    expect(indexDoc({ ...d, text: "word\n\n".repeat(60) }).failure).toBe("tooMany")
  })
  it.each(["en", "zh-CN"] as const)("finds and ranks real passages for %s", (lang) => {
    const t = words[lang],
      docs = library(t)
    const run = search(docs, t.query, settings, 1)
    expect(run.hits[0].doc.id).toBe("returns")
    expect(run.hits[0].score).toBe(100)
    expect(run.hits.length).toBe(3)
    expect(run.hits.some((h) => h.related.length)).toBe(true)
    expect(run.hits.some((h) => h.doc.failure)).toBe(false)
    const strict = search(docs, t.query, { ...settings, threshold: 95 }, 2)
    expect(strict.hits.length).toBe(1)
    expect(compare(run, strict).filter((d) => d.kind === "removed")).toHaveLength(2)
    expect(search(docs, t.query, { ...settings, limit: 1 }, 2).hits).toHaveLength(1)
  })
  it("uses an actual inverted index and stable immutable snapshots", () => {
    const d = indexDoc({ ...source(words.en, "new"), text: "orbit orbit\n\nnebula" })
    expect(terms("Orbit orbit.+?")).toEqual(["orbit"])
    const run = search([d], "orbit", settings, 1)
    expect(run.hits[0].chunk.text).toBe("orbit orbit")
    const revised = indexDoc({ ...d, text: "nebula", revision: 2 })
    const fresh = search([revised], "orbit", settings, 2)
    expect(fresh.hits).toHaveLength(0)
    expect(run.hits[0].doc.revision).toBe(1)
    expect(search([d], "!!!", settings, 3).hits).toHaveLength(0)
  })
})
it("matches repeated passages one to one across a prefix and explains rank movement", () => {
  const d = source(words.en, "returns")
  const run = (text: string) => search([indexDoc({ ...d, text })], "orbit", settings, 1)
  const before = run("orbit 1\n\norbit 1")
  const after = run("orbit 0\n\norbit 1\n\norbit 1")
  const result = compare(before, after)
  expect(result.map((r) => r.kind)).toEqual(["added", "updated", "updated"])
  expect(result[1].before).toBe(before.hits[0])
  expect(result[2].before).toBe(before.hits[1])
})
