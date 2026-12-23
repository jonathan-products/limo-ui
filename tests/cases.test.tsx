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
  (path) => {
    history.replaceState(null, "", "/" + path)
    render(<App />)
    expect(screen.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible()
    const nav = screen.getByRole("navigation", { name: "Library navigation" })
    expect(within(nav).getByRole("link", { name: "Cases" })).toHaveAttribute("aria-current", "page")
    const main = within(screen.getByRole("main"))
    for (const name of ["Linear", "Stack AI", "ChatGPT", "v0 / Lovable", "Perplexity", "GitHub / Codex"]) {
      expect(main.getByRole("heading", { name })).toBeVisible()
    }
    const links = main
      .getAllByRole<HTMLAnchorElement>("link")
      .filter((link) => link.hash.startsWith("#/components/"))
    expect(links.length).toBeGreaterThanOrEqual(12)
    for (const link of links) {
      expect(catalog.find((item) => item.url === link.hash)?.title).toEqual(link.textContent)
    }
    for (const { id, name } of projects) {
      const card = main.getByRole("heading", { name }).closest("article")!
      if (available.some((entry) => entry.id === id)) {
        expect(within(card).getByRole("link", { name })).toHaveAttribute("href", "#/cases/" + id)
        expect(within(card).queryByText("In progress")).toBeNull()
      } else {
        expect(within(card).getByText("In progress")).toBeVisible()
        expect(card.querySelector('a[href^="#/cases/"]')).toBeNull()
      }
    }
  },
)
