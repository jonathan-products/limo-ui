import { render, screen, within } from "@testing-library/react"
import { expect, it } from "vitest"
import Home from "../site/Home"
import { projects } from "../site/cases/projects"

it("features registered cases with a product, workflow and direct launch destination", async () => {
  expect(projects).toHaveLength(21)
  render(<Home />)
  const featured = within(await screen.findByRole("region", { name: "Featured cases" }))
  expect(featured.getAllByRole("link")).toHaveLength(Math.min(projects.length, 21) + 1)
  for (const item of projects.slice(0, 21)) {
    const card = featured.getByRole("link", { name: item.name })
    expect(card).toHaveAttribute("href", "#/cases/" + item.id)
    expect(card).toHaveAttribute("id", "home-launch-" + item.id)
    expect(card.closest("article")).toHaveTextContent(item.category)
    expect(card.closest("article")).toHaveTextContent(item.summary)
    expect(card).toHaveAccessibleDescription(item.summary)
  }
  expect(featured.getByRole("link", { name: /View all cases/ })).toHaveAttribute("href", "#/cases")
})
