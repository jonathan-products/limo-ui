import { expect, it } from "vitest"
import { catalog } from "../site/catalog"
import { roadmap } from "../site/roadmap"
import { available } from "../site/cases/registry"
import { groups, roadmap as caseRoadmap } from "../site/cases/roadmap"
import { messages } from "../site/messages"
import { readFileSync, readdirSync } from "node:fs"

const inventory = JSON.parse(readFileSync("docs/i18n-migration.json", "utf8")) as {
  legacyEnglishExampleIds: string[]
  fullyLocalizedExamples: { id: string; evidence: string }[]
  migrationCandidates: {
    id: string
    status: "partial" | "awaiting-acceptance"
    remaining: string
    sourceLocalization: "static" | "stock-only-or-neutral"
  }[]
  caseInternalLibraryMessagesPending: { id: string; status: string }[]
}

it("translates every catalog description, roadmap group and case metadata", () => {
  const source = [
    ...catalog.flatMap((entry) => [entry.category, entry.description]),
    ...roadmap.map((entry) => entry.group),
  ]
  for (const key of new Set(source)) {
    expect(Object.hasOwn(messages["zh-CN"], key), key).toBe(true)
  }
  const scenarios = [...available, ...caseRoadmap.flatMap(({ items }) => items)]
  expect(new Set(scenarios.map(({ name }) => name)).size).toBe(scenarios.length)
  for (const item of available) {
    expect(item.category.trim()).not.toBe("")
    expect(item.summary.trim()).not.toBe("")
    expect(item.categoryZh).toMatch(/\p{Script=Han}/u)
    expect(item.summaryZh).toMatch(/\p{Script=Han}/u)
  }
  for (const group of groups) expect(group.titleZh).toMatch(/\p{Script=Han}/u)
  for (const proposal of caseRoadmap.flatMap(({ items }) => items))
    expect(proposal.summaryZh).toMatch(/\p{Script=Han}/u)
})

it("accounts for every site example and requires evidence for new localized examples", () => {
  const files = readdirSync("site/examples")
    .filter((p) => p.endsWith(".tsx"))
    .map((p) => p.slice(0, -4))
  const frozenBaseline = JSON.parse(readFileSync("docs/i18n-legacy-baseline.json", "utf8")) as string[]
  expect(new Set(frozenBaseline).size).toBe(frozenBaseline.length)
  const debt = [...inventory.legacyEnglishExampleIds, ...inventory.migrationCandidates.map(({ id }) => id)]
  for (const id of debt)
    expect(frozenBaseline, "New example must provide localization evidence: " + id).toContain(id)
  const ids = [
    ...inventory.legacyEnglishExampleIds,
    ...inventory.fullyLocalizedExamples.map((entry) => entry.id),
    ...inventory.migrationCandidates.map((entry) => entry.id),
  ]
  expect(new Set(ids).size).toBe(ids.length)
  expect([...ids].sort()).toEqual(files.sort())
  for (const entry of inventory.migrationCandidates) {
    expect(["partial", "awaiting-acceptance"]).toContain(entry.status)
    expect(entry.remaining.trim()).not.toBe("")
    const source = readFileSync(`site/examples/${entry.id}.tsx`, "utf8")
    // Neutral and stock-only examples intentionally retain original test data or code.
    expect(["static", "stock-only-or-neutral"]).toContain(entry.sourceLocalization)
    if (entry.sourceLocalization === "static") {
      expect(source).toMatch(/useLimoLocale/)
      expect(source).not.toMatch(/from ["']\.\.\/i18n/)
    } else {
      expect(frozenBaseline).toContain(entry.id)
      expect(source).not.toMatch(/useLimoLocale/)
    }
  }
  for (const entry of inventory.fullyLocalizedExamples) {
    expect(entry.evidence.trim()).not.toBe("")
    expect(readFileSync(`site/examples/${entry.id}.tsx`, "utf8")).toMatch(
      /useLimoLocale|useLocale|locale|messages/,
    )
  }
})

it("rejects hard-coded English accessible names in reusable component JSX", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((path) =>
    path.endsWith(".tsx"),
  )
  for (const file of files) {
    const source = readFileSync("src/" + file, "utf8")
    // Use a typed locale resource even for non-visible accessible names. Caller
    // names/IDs remain expressions; this gate intentionally targets literals.
    expect(source, file).not.toMatch(/aria-label\s*=\s*(?:"[A-Za-z][^"]*"|\{\s*"[A-Za-z][^"]*"\s*\})/)
  }
})
