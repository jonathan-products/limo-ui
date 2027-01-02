import { existsSync, readdirSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { catalog, categories } from "../site/catalog"

const sorted = (names: readonly string[]) => [...names].sort()

it("gives every example exactly one catalog entry and a unique route", () => {
  const files = readdirSync("site/examples").filter((file) => file.endsWith(".tsx"))
  expect(sorted(catalog.map(({ id }) => id + ".tsx"))).toEqual(sorted(files))
  expect(new Set(catalog.map(({ url }) => url)).size).toBe(catalog.length)
  for (const item of catalog) {
    expect(categories.slice(1), item.id).toContain(item.category)
    expect(item.props, item.id).toBeTruthy()
  }
})

it("includes every library stylesheet exactly once in the packed CSS entry", () => {
  const sheets = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css") && file !== "styles.css")
    .map((file) => "./" + file.replaceAll("\\", "/"))
  // The packer in scripts/styles.mjs reads direct, double-quoted imports.
  const entry = readFileSync("src/styles.css", "utf8")
  const imports = Array.from(entry.matchAll(/^@import "(.+?)";/gm), (match) => match[1])
  expect(sorted(imports)).toEqual(sorted(sheets))
})

it("points the agent harness at the design and motion contracts", () => {
  const files = ["AGENTS.md", "DESIGN.md", "MOTIONS.md"] as const
  const docs = Object.fromEntries(files.map((file) => [file, readFileSync(file, "utf8")]))
  expect(docs["AGENTS.md"]).toContain("](DESIGN.md)")
  expect(docs["AGENTS.md"]).toContain("](MOTIONS.md)")
  expect(docs["AGENTS.md"]).toContain("docs/design-review.md")
  expect(docs["DESIGN.md"]).toContain("src/tokens.css")
  expect(docs["DESIGN.md"]).toContain("--limo-surface")
  expect(docs["MOTIONS.md"]).toContain("prefers-reduced-motion")
  expect(docs["MOTIONS.md"]).toContain("--limo-duration")
  expect(docs["MOTIONS.md"]).toContain("NumericTicker")
  expect(docs["DESIGN.md"]).toMatch(/AdaptiveHeight[\s\S]{0,800}inner wrapper/)
  expect(docs["AGENTS.md"]).toMatch(/AdaptiveHeight[\s\S]{0,500}inner wrapper/)

  for (const file of files) {
    const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "."
    for (const match of docs[file].matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].split("#")[0]
      if (!target || /^[a-z]+:/i.test(target)) continue
      const resolved = target.startsWith("/") ? target.slice(1) : `${dir}/${target}`.replace(/^\.\//, "")
      expect(existsSync(resolved), `${file} -> ${target}`).toBe(true)
    }
  }
})

it("keeps published example counts and checked roadmap items in sync with the gallery", () => {
  const readme = readFileSync("README.md", "utf8")
  const roadmap = readFileSync("docs/roadmap.md", "utf8")
  const checked = Array.from(roadmap.matchAll(/^- \[x\] (.+)$/gm), (match) => match[1])
  expect.soft(sorted(checked), "Run npm run roadmap").toEqual(sorted(catalog.map(({ title }) => title)))

  for (const match of readme.matchAll(/(\d+) working examples/g)) {
    expect.soft(Number(match[1]), "README.md: " + match[0]).toBe(catalog.length)
  }
  for (const match of roadmap.matchAll(/(\d+) checked items/g)) {
    expect.soft(Number(match[1]), "docs/roadmap.md: " + match[0]).toBe(checked.length)
  }
  // Later phases may include working examples. Count all rows within each section.
  for (const section of roadmap.split(/^## /m).slice(1)) {
    const heading = section.split("\n", 1)[0]
    const count = heading.match(/\((\d+)\)\s*$/)
    if (count) expect.soft(Number(count[1]), heading).toBe([...section.matchAll(/^- \[[ x]\] /gm)].length)
  }
})
