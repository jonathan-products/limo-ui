import { readFileSync } from "node:fs"
import {
  createSourceFile,
  ScriptTarget,
  isImportDeclaration,
  isExportDeclaration,
  isNamedImports,
  isStringLiteral,
} from "typescript"
import { expect, it } from "vitest"
import * as library from "@limo-ui/react"
import { available } from "../site/cases/registry"
import { catalog } from "../site/catalog"

it("enables exactly the reviewed workspaces and public helpers", () => {
  expect(available.map(({ url }) => url)).toEqual([
    "#/cases/linear",
    "#/cases/tide",
    "#/cases/stack-ai",
    "#/cases/chatgpt",
    "#/cases/perplexity",
    "#/cases/v0",
    "#/cases/codex",
    "#/cases/multica",
    "#/cases/orca",
    "#/cases/langfuse",
    "#/cases/opencode",
    "#/cases/cursor",
    "#/cases/n8n",
    "#/cases/dify",
    "#/cases/openrouter",
    "#/cases/supabase",
    "#/cases/sentry",
    "#/cases/posthog",
    "#/cases/airtable",
    "#/cases/notion",
    "#/cases/slack",
    "#/cases/calendly",
    "#/cases/figma",
    "#/cases/gamma",
    "#/cases/elevenlabs",
    "#/cases/granola",
    "#/cases/raycast",
  ])
  expect(library).toHaveProperty("AdaptiveHeight")
  expect(library).toHaveProperty("useRowSelection")
})

it.each(available)(
  "matches $id source files and public component links",
  async ({ id, loadView, components, files }) => {
    const paths = files.map(({ path }) => path)
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.every((path) => !/preview|fixture|\.spec\.|playwright|test\./i.test(path))).toBe(true)
    expect(paths[0]).toMatch(/Case\.tsx$/)
    expect((await loadView()).name).toBe(paths[0].slice(0, -4))
    const stylesheet =
      new Map([
        ["cursor", "parcel.css"],
        ["n8n", "switchyard.css"],
        ["openrouter", "boreal.css"],
        ["supabase", "grove.css"],
        ["posthog", "inlet.css"],
        ["airtable", "atlas.css"],
        ["slack", "canopy.css"],
        ["calendly", "meridian.css"],
        ["gamma", "prism.css"],
        ["elevenlabs", "sonora.css"],
        ["raycast", "glint.css"],
      ]).get(id) ?? id + ".css"
    expect(paths).toContain(stylesheet)
    const imports = new Set<string>()
    for (const { path, load } of files) {
      const text = await load()
      expect(text).toBe(readFileSync("site/cases/" + id + "/" + path, "utf8"))
      expect(text).not.toContain("../../../src")
      if (!/\.tsx?$/.test(path)) continue
      // Parse declarations only. Parcel also includes simulated TypeScript files in its editor.
      for (const node of createSourceFile(path, text, ScriptTarget.Latest).statements) {
        if (!isImportDeclaration(node) && !isExportDeclaration(node)) continue
        if (!node.moduleSpecifier || !isStringLiteral(node.moduleSpecifier)) continue
        const specifier = node.moduleSpecifier.text
        if (specifier.startsWith("./")) {
          const local = specifier.slice(2)
          // Embedded swatches are binary assets. Only expose their import statements in Source.
          if (/^[\w-]+\.webp\?inline$/.test(local)) {
            const bytes = readFileSync("site/cases/" + id + "/" + local.split("?")[0])
            expect(bytes.toString("ascii", 0, 4)).toBe("RIFF")
            expect(bytes.toString("ascii", 8, 12)).toBe("WEBP")
            continue
          }
          expect(
            paths.some((item) => item === local || item === local + ".tsx" || item === local + ".ts"),
            local,
          ).toBe(true)
        }
        if (specifier !== "@limo-ui/react" || !isImportDeclaration(node)) continue
        const bindings = node.importClause?.namedBindings
        if (!bindings || !isNamedImports(bindings)) continue
        for (const part of bindings.elements) {
          const name = (part.propertyName ?? part.name).text
          if (catalog.some((item) => item.id === name)) imports.add(name)
        }
      }
    }
    expect([...components].sort()).toEqual([...imports].sort())
  },
)
