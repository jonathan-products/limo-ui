import { createServer } from "vite"
import { writeFile } from "node:fs/promises"

const vite = await createServer({
  optimizeDeps: { noDiscovery: true },
  cacheDir: "node_modules/.roadmap-cache",
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
})
try {
  const { roadmap } = await vite.ssrLoadModule("/site/roadmap.ts")
  const { catalogByTitle } = await vite.ssrLoadModule("/site/catalog.ts")
  const { phases } = await vite.ssrLoadModule("/site/PlanPage.tsx")
  const items = roadmap.flatMap((group) => group.items)
  const live = catalogByTitle.size
  const checks = roadmap.find((g) => g.group === "Default design").items.length
  const intro = [
    "# Limo UI roadmap",
    "",
    "Start with the [design review](design-review.md). Soft is the visual baseline. The first six examples are where we test motion, keyboard interaction and adaptive layouts.",
    "",
    "This inventory covers " +
      (items.length - checks) +
      " components and product patterns, plus " +
      checks +
      " decisions about the design system. The " +
      live +
      " checked items have working examples. They still need design approval and release review. Unchecked items are proposed work.",
    "",
    "The interactive version lives under Roadmap in the playground. Update the catalog and roadmap data, then run `npm run roadmap` to refresh this document.",
    "",
    "The [product case roadmap](README.md#product-cases) tracks complete workflows separately from this component inventory.",
    "",
    "See the [component research](component-research.md) for the comparison with ten reference sites and the first implementation briefs.",
  ]
  const content = phases.flatMap((name, i) => {
    const groups = roadmap.filter((g) => g.phase === i)
    const count = groups.flatMap((g) => g.items).length
    return [
      "",
      "## " + (i === 0 ? "Current" : "Phase " + i) + " · " + name + " (" + count + ")",
      ...groups.flatMap((g) => [
        "",
        "### " + g.group,
        "",
        ...g.items.map((label) => "- [" + (catalogByTitle.has(label) ? "x" : " ") + "] " + label),
      ]),
    ]
  })
  await writeFile("docs/roadmap.md", [...intro, ...content, ""].join("\n"))
} finally {
  await vite.close()
}
