import { expect, it } from "vitest"
import { act, screen } from "@testing-library/react"

it("boots the real application entry into the HTML root", async () => {
  document.body.innerHTML = '<div id="root"></div>'
  await act(async () => {
    await import("../site/entry.js")
  })
  expect(await screen.findByRole("heading", { name: "Design playground" })).toBeVisible()
  expect(screen.getAllByRole("article")).toHaveLength(6)
  expect(screen.getByRole("button", { name: "Soft" })).toHaveAttribute("aria-pressed", "true")
})
