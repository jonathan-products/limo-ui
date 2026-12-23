import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import * as library from "@limo-ui/react"
import { available } from "../site/cases/registry"
import { catalog } from "../site/catalog"

it("enables exactly the reviewed workspaces with portable, matching source and component links", async () => {
  expect(available.map(({ url }) => url)).toEqual([
    "#/cases/linear",
    "#/cases/stack-ai",
    "#/cases/chatgpt",
    "#/cases/perplexity",
    "#/cases/v0",
    "#/cases/codex",
    "#/cases/multica",
    "#/cases/orca",
    "#/cases/langfuse",
  ])
  expect(library).toHaveProperty("AdaptiveHeight")
  expect(library).toHaveProperty("useRowSelection")
  for (const { id, loadView, components, files } of available) {
    const paths = files.map(({ path }) => path)
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.every((path) => !/preview|fixture|\.spec\.|playwright|test\./i.test(path))).toBe(true)
    expect(paths[0]).toMatch(/Case\.tsx$/)
    expect((await loadView()).name).toBe(paths[0].slice(0, -4))
    expect(paths).toContain(id + ".css")
    const imports = new Set<string>()
    for (const { path, load } of files) {
      const text = await load()
      expect(text).toBe(readFileSync("site/cases/" + id + "/" + path, "utf8"))
      expect(text).not.toContain("../../../src")
      for (const [, local] of text.matchAll(/import (?:[^"]*?from )?"\.\/([^"]+)"/g)) {
        expect(
          paths.some((item) => item === local || item === local + ".tsx" || item === local + ".ts"),
          local,
        ).toBe(true)
      }
      for (const [, list] of text.matchAll(/import \{([^}]+)\} from "@limo-ui\/react"/g)) {
        for (const name of list.split(",").map((part) => part.trim())) {
          if (catalog.some((item) => item.id === name)) imports.add(name)
        }
      }
    }
    expect([...components].sort()).toEqual([...imports].sort())
  }
})
