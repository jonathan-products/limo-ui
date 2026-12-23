import { expect, it } from "vitest"
import { catalog } from "../site/catalog"
import { roadmap } from "../site/roadmap"
import { available, caseGroups, priorities } from "../site/cases/registry"
import { messages } from "../site/messages"
import { readFileSync, readdirSync } from "node:fs"

const inventory = JSON.parse(readFileSync("docs/i18n-migration.json", "utf8")) as {
  legacyEnglishExampleIds: string[]
  fullyLocalizedExamples: { id: string; evidence: string }[]
  migrationCandidates: { id: string; status: "partial" | "awaiting-acceptance"; remaining: string }[]
  caseInternalLibraryMessagesPending: { id: string; status: string }[]
}

it("translates every catalog description, roadmap group and case metadata", () => {
  const source = [
    ...catalog.flatMap((entry) => [entry.category, entry.description]),
    ...roadmap.map((entry) => entry.group),
    ...available.flatMap((entry) => [entry.category, entry.summary]),
    ...caseGroups.map((group) => group.title),
    ...priorities.map((entry) => entry.summary),
  ]
  for (const key of new Set(source)) {
    expect(Object.hasOwn(messages["zh-CN"], key), key).toBe(true)
  }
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
    // These simple demos inherit locale provider labels from their stock components.
    if (!["CodeBlock", "ResponseFeedback"].includes(entry.id))
      expect(source).toMatch(/useLimoLocale|locale|messages/)
  }
  for (const entry of inventory.fullyLocalizedExamples) {
    expect(entry.evidence.trim()).not.toBe("")
    expect(readFileSync(`site/examples/${entry.id}.tsx`, "utf8")).toMatch(
      /useLimoLocale|useLocale|locale|messages/,
    )
  }
})
