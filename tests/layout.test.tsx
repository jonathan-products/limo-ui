import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, it } from "vitest"
import { App } from "../site/App"

beforeEach(() => {
  history.replaceState(null, "", "/")
  localStorage.clear()
})

it("shows the home and changes the featured example", async () => {
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole("heading", { name: "UI for modern applications" })).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Inputs" }))
  expect(screen.getByRole("link", { name: "Button" })).toHaveAttribute("href", "#/components/Button")
  expect(screen.getByRole("link", { name: "Browse components" })).toHaveAttribute("href", "#/components")
})

it("navigates the component index and collapses groups", async () => {
  history.replaceState(null, "", "/#/components")
  const user = userEvent.setup()
  render(<App />)
  const index = screen.getByRole("navigation", { name: "Component index" })
  await user.click(within(index).getByRole("button", { name: /Inputs/ }))
  expect(within(index).queryByRole("link", { name: "Button" })).toBeNull()
  await user.click(within(index).getByRole("button", { name: /Inputs/ }))
  await user.click(within(index).getByRole("link", { name: "Button" }))
  expect(await screen.findByRole("heading", { name: "Button", level: 1 })).toBeVisible()
})

it("marks the current workspace page and exposes its section links", () => {
  history.replaceState(null, "", "/#/docs/installation")
  render(<App />)
  const navigation = screen.getByRole("navigation", { name: "Library navigation" })
  expect(within(navigation).getByRole("link", { name: "Installation" })).toHaveAttribute(
    "aria-current",
    "page",
  )
  const sections = screen.getByRole("navigation", { name: "Page sections" })
  expect(within(sections).getByRole("button", { name: "Manual installation" })).toBeVisible()
})
