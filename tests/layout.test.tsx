import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, it } from "vitest"
import { App } from "../site/App"
import LibraryIndex from "../site/LibraryIndex"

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

it("navigates the component index and collapses groups", () => {
  render(<LibraryIndex route="components" onSearch={() => {}} />)
  const index = screen.getByRole("navigation", { name: "Component index" })
  const inputs = within(index).getByText("Inputs", { selector: "button" })
  fireEvent.click(inputs)
  expect(within(index).queryByText("Button")).toBeNull()
  fireEvent.click(inputs)
  expect(within(index).getByText("Button")).toHaveAttribute("href", "#/components/Button")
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
