import { expect, it } from "vitest"
import { catalog } from "../site/catalog"
import { roadmap } from "../site/roadmap"
import { available, caseGroups, priorities } from "../site/cases/registry"
import { messages } from "../site/messages"
import { readFileSync, readdirSync } from "node:fs"

const inventory = JSON.parse(readFileSync("docs/i18n-migration.json", "utf8")) as {
  legacyEnglishExampleIds: string[]
  fullyLocalizedExamples: { id: string; evidence: string }[]
  caseInternalLibraryMessagesPending: string[]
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
  const ids = [
    ...inventory.legacyEnglishExampleIds,
    ...inventory.fullyLocalizedExamples.map((entry) => entry.id),
  ]
  expect(new Set(ids).size).toBe(ids.length)
  expect([...ids].sort()).toEqual(files.sort())
  for (const entry of inventory.fullyLocalizedExamples) {
    expect(entry.evidence.trim()).not.toBe("")
    expect(readFileSync(`site/examples/${entry.id}.tsx`, "utf8")).toMatch(/useLocale|locale|messages/)
  }
})
