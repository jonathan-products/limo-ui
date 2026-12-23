import { render, screen, within } from "@testing-library/react"
import { beforeEach, expect, it, vi } from "vitest"
import { App } from "../site/App"
import { available, projects } from "../site/cases/registry"
import { catalog } from "../site/catalog"

beforeEach(() => {
  history.replaceState(null, "", "/")
  vi.spyOn(window, "fetch").mockResolvedValue(new Response(null, { status: 404 }))
})

it("links to Cases from the home navigation", () => {
  render(<App />)
  const main = screen.getByRole("navigation", { name: "Main" })
  expect(within(main).getByRole("link", { name: "Cases" })).toHaveAttribute("href", "#/cases")
})

it.each(["#/cases", "#/cases/constructor", "#/cases/linear/unrelated"])(
  "shows the index and real component links for %s",
  async (path) => {
    history.replaceState(null, "", "/" + path)
    render(<App />)
    expect(await screen.findByRole("heading", { level: 1, name: "Cases" })).toBeVisible()
    const nav = screen.getByRole("navigation", { name: "Library navigation" })
    expect(within(nav).getByRole("link", { name: "Cases" })).toHaveAttribute("aria-current", "page")
    await screen.findByRole("link", { name: "Linear" })
    const main = within(screen.getByRole("main"))
    for (const name of [
      "Linear",
      "Stack AI",
      "ChatGPT",
      "v0",
      "Perplexity",
      "Codex",
      "Airtable",
      "PostHog",
      "Calendly",
    ]) {
      expect(main.getByRole("heading", { name })).toBeVisible()
    }
    const links = main
      .getAllByRole<HTMLAnchorElement>("link")
      .filter((link) => link.hash.startsWith("#/components/"))
    expect(links).toHaveLength(55)
    for (const [group, names] of Object.entries({
      "Creation & productivity": ["ChatGPT", "v0"],
      "Data & collaboration": ["Linear"],
      "AI workflows": ["Stack AI", "Perplexity", "Langfuse", "n8n", "Dify", "OpenRouter"],
      "Agents & engineering": ["Codex", "Multica", "Orca", "OpenCode", "Cursor", "Supabase"],
    })) {
      const section = within(main.getByRole("region", { name: group }))
      expect(
        section.getAllByRole("article").map((item) => within(item).getByRole("heading").textContent),
      ).toEqual(names)
    }
    for (const link of links) {
      expect(catalog.find((item) => item.url === link.hash)?.title).toEqual(link.textContent)
    }
    for (const { id, name, summary } of projects) {
      const card = main.getByRole("heading", { name }).closest("article")!
      expect(available.some((entry) => entry.id === id)).toBe(true)
      expect(within(card).getByRole("link", { name })).toHaveAttribute("href", "#/cases/" + id)
      expect(within(card).getByRole("link", { name })).toHaveAccessibleDescription(summary)
      expect(within(card).queryByText("In progress")).toBeNull()
    }
  },
)

it("keeps the remaining planned scenarios separate from real case links", async () => {
  history.replaceState(null, "", "/#/cases/sentry")
  render(<App />)
  const roadmap = await screen.findByRole("region", { name: "Case roadmap" })
  const rows = within(roadmap).getAllByRole("listitem")
  expect(rows.map((row) => within(row).getByRole("heading", { level: 3 }).textContent).sort()).toEqual(
    [
      "Sentry",
      "PostHog",
      "Airtable",
      "Notion",
      "Slack",
      "Calendly",
      "Raycast",
      "Figma",
      "Gamma",
      "ElevenLabs",
      "Granola",
    ].sort(),
  )
  expect(
    rows
      .filter((row) => row.textContent?.includes("In development"))
      .map((row) => within(row).getByRole("heading").textContent),
  ).toEqual([])
  expect(roadmap.querySelector('a[href^="#/cases/"]')).toBeNull()
  for (const row of rows) expect(within(row).getAllByRole("link").length).toBeGreaterThanOrEqual(2)
  expect(screen.getByRole("main").querySelectorAll('a[href^="#/cases/"]')).toHaveLength(15)
})
