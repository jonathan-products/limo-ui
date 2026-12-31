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
    expect(links).toHaveLength(54)
    for (const [group, names] of Object.entries({
      "Creation & productivity": [
        "Tide",
        "ChatGPT",
        "v0",
        "Calendly",
        "Figma",
        "Gamma",
        "ElevenLabs",
        "Granola",
        "Raycast",
      ],
      "Data & collaboration": ["Linear", "PostHog", "Airtable", "Notion", "Slack"],
      "AI workflows": ["Stack AI", "Perplexity", "Langfuse", "n8n", "Dify", "OpenRouter"],
      "Agents & engineering": ["Codex", "Multica", "Orca", "OpenCode", "Cursor", "Supabase", "Sentry"],
    })) {
      const section = within(main.getByRole("region", { name: group }))
      expect(
        section.getAllByRole("article").map((item) => within(item).getByRole("heading").textContent),
      ).toEqual(names)
    }
    for (const link of links) {
      expect(catalog.find((item) => item.url === link.hash)?.title).toEqual(link.textContent)
    }
    // Index the collection once instead of re-scanning every card for every heading.
    const cards = new Map(
      main.getAllByRole("article").map((card) => [within(card).getByRole("heading").textContent, card]),
    )
    expect(cards.size).toBe(projects.length)
    for (const { id, name, summary } of projects) {
      const card = cards.get(name)!
      expect(within(card).getByRole("heading", { name })).toBeVisible()
      expect(available.some((entry) => entry.id === id)).toBe(true)
      expect(within(card).getByRole("link", { name })).toHaveAttribute("href", "#/cases/" + id)
      expect(within(card).getByRole("link", { name })).toHaveAccessibleDescription(summary)
      expect(within(card).queryByText("In progress")).toBeNull()
    }
  },
)

it("falls back to the full directory without dead roadmap controls for unknown routes", async () => {
  history.replaceState(null, "", "/#/cases/unregistered")
  render(<App />)
  await screen.findByRole("link", { name: "Raycast" })
  const main = screen.getByRole("main")
  expect(main.querySelectorAll('a[href^="#/cases/"]')).toHaveLength(27)
  expect(within(main).queryByRole("region", { name: "Case roadmap" })).toBeNull()
  expect(within(main).queryByText(/upcoming/)).toBeNull()
  expect(within(main).getByText("27 live")).toBeVisible()
})
