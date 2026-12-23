import { render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import Directory from "../site/cases/Directory"
import { available } from "../site/cases/registry"

vi.mock("../site/cases/roadmap", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../site/cases/roadmap")>()),
  roadmap: [
    {
      group: "creation",
      items: [
        {
          name: "Unregistered example",
          summary: "Inspect a page",
          summaryZh: "检查页面",
          related: ["Button", "Input"],
        },
      ],
    },
  ],
}))

it("a future proposal exposes only real component links and no case launch", () => {
  render(<Directory filters={{ current: { query: "", group: "" } }} onSections={vi.fn()} />)
  const region = screen.getByRole("region", { name: "Case roadmap" })
  expect(screen.getByRole("button", { name: "1 upcoming" })).toBeEnabled()
  expect(within(region).getAllByRole("listitem")).toHaveLength(1)
  expect(within(region).getByRole("heading", { name: "Unregistered example" })).toBeVisible()
  expect(within(region).getByText("Planned")).toBeVisible()
  expect(
    within(region)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href")),
  ).toEqual(["#/components/Button", "#/components/Input"])
  expect(region.querySelector('a[href^="#/cases/"]')).toBeNull()
  expect(screen.getByRole("main").querySelectorAll('a[href^="#/cases/"]')).toHaveLength(available.length)
})
