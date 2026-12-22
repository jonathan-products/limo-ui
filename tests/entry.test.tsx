import { expect, it } from "vitest"
import { act, screen } from "@testing-library/react"

// A cold worker transforms the full gallery while importing the real entry.
it("boots the real application entry into the HTML root", async () => {
  document.body.innerHTML = '<div id="root"></div>'
  await act(async () => {
    await import("../site/entry.js")
  })
  expect(await screen.findByRole("heading", { name: "UI for modern applications" })).toBeVisible()
  await act(async () => {
    location.hash = "#/playground"
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  })
  expect(await screen.findByRole("heading", { name: "Design playground" })).toBeVisible()
  expect(screen.getAllByRole("article")).toHaveLength(6)
  expect(screen.getByRole("button", { name: "Soft" })).toHaveAttribute("aria-pressed", "true")
}, 60_000)
