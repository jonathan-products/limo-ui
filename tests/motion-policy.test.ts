import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { catalog } from "../site/catalog"

it("gives every published example one motion review, including intentionally static components", () => {
  const review = readFileSync("docs/design-review.md", "utf8")
  const covered = [...review.matchAll(/^\| `(\w+)` +\|/gm)].map(([, id]) => id)
  expect(covered.sort()).toEqual(catalog.map(({ id }) => id).sort())
  expect(readFileSync("AGENTS.md", "utf8")).toContain("docs/design-review.md")
})
