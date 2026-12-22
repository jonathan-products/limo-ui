import { render, screen, fireEvent, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import { App } from "../site/App"
import { roadmap } from "../site/roadmap"
import { catalog } from "../site/catalog"

beforeEach(() => {
  history.replaceState(null, "", "/")
  localStorage.clear()
  document.documentElement.dataset.limoTheme = "light"
})

describe("Limo UI design review", () => {
  it("starts with six interactive samples, preserves form state on restyling and resizing", async () => {
    history.replaceState(null, "", "/#/playground")
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getAllByRole("article")).toHaveLength(6)
    const workspace = screen.getByLabelText("Workspace name")
    await user.clear(workspace)
    await user.type(workspace, "Orchard")
    await user.click(screen.getByRole("button", { name: "Fluid" }))
    fireEvent.change(screen.getByLabelText("Preview width"), { target: { value: "252" } })
    expect(screen.getByRole("main")).toHaveStyle({ "--demo-width": "252px" })
    expect(screen.getByLabelText("Workspace name")).toHaveValue("Orchard")
    await user.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Orchard")).toBeVisible()
    expect(screen.getByRole("group", { name: "Review" }).closest(".limo-adaptive")).toHaveAttribute(
      "data-direction",
      "forward",
    )
    await user.click(screen.getByRole("button", { name: "Back" }))
    expect(screen.getByRole("group", { name: "Workspace" }).closest(".limo-adaptive")).toHaveAttribute(
      "data-direction",
      "back",
    )
    expect(screen.getByLabelText("Workspace name")).toHaveValue("Orchard")
  })
  it("previews all three springs on one synchronized control", async () => {
    history.replaceState(null, "", "/#/playground")
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole("button", { name: "Compare" }))
    expect(screen.getAllByRole("article")).toHaveLength(3)
    const switches = screen.getAllByRole("switch", { name: "Notifications" })
    expect(switches).toHaveLength(3)
    await user.click(screen.getByRole("button", { name: "Play motion" }))
    for (const control of switches) expect(control).not.toBeChecked()
    await user.click(screen.getByRole("button", { name: "Play motion" }))
    for (const control of switches) expect(control).toBeChecked()
    await user.click(screen.getByRole("button", { name: "Use Precise" }))
    expect(screen.getByRole("button", { name: "Precise" })).toHaveAttribute("aria-pressed", "true")
  })
  it("retains the draft when expanding and collapsing, resets explicitly", async () => {
    history.replaceState(null, "", "/#/playground")
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByPlaceholderText("Ask anything..."), "draft")
    await user.click(screen.getByRole("button", { name: "Expand AI Chat" }))
    expect(screen.getByPlaceholderText("Ask anything...")).toHaveValue("draft")
    await user.click(screen.getByRole("button", { name: "Collapse AI Chat" }))
    await user.click(screen.getByRole("button", { name: "Reset AI Chat" }))
    expect(screen.getByPlaceholderText("Ask anything...")).toHaveValue("")
  })
  it("visits the gallery, filters, bookmarks and shows source from the same component", async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(screen.getByRole("link", { name: "Components" }))
    await waitFor(() =>
      expect(container.querySelectorAll(".gallery .grid > article")).toHaveLength(catalog.length),
    )
    const filters = screen.getByRole("navigation", { name: "Filter components" })
    await user.click(within(filters).getByRole("button", { name: "AI" }))
    expect(container.querySelectorAll(".gallery .grid > article")).toHaveLength(
      catalog.filter(({ category }) => category === "AI").length,
    )
    const task = container.querySelector('[data-component="AITask"]')!.closest("article")!
    await user.click(within(task).getByRole("button", { name: "Bookmark AI Task" }))
    const toolbar = container.querySelector<HTMLElement>(".gallery .filter-actions")!
    await user.click(within(toolbar).getByRole("button", { name: "Show bookmarks" }))
    const row = screen.getByRole("article")
    await user.click(within(row).getByRole("link", { name: "View AI Task code" }))
    await waitFor(() => expect(document.querySelector("pre")).toHaveTextContent("AITask"))
  }, 20_000)
  it("links completed prototypes from their original roadmap phase", async () => {
    history.replaceState(null, "", "/#/roadmap")
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole("button", { name: "Foundations" }))
    await user.type(screen.getByRole("searchbox"), "Numeric Ticker")
    await user.click(screen.getByRole("link", { name: "Numeric Ticker" }))
    expect(await screen.findByRole("heading", { name: "Numeric Ticker" })).toBeVisible()
  })
  it("checks catalog identity and roadmap integrity", () => {
    const all = roadmap.flatMap((g) => g.items)
    expect(new Set(all).size).toBe(all.length)
    expect(all.length).toBeGreaterThan(190)
    expect(catalog.filter((c) => !all.includes(c.title))).toEqual([])
    expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length)
    for (const item of catalog) expect(item.code).toContain("@limo-ui/react")
  })
})
it("can choose a motion curve independently from geometry and export the CSS", async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole("link", { name: "Tokens" }))
  await user.click(await screen.findByRole("button", { name: "Bouncy" }))
  expect(document.querySelector("pre")).toHaveTextContent("--limo-rounding: 1.25")
  expect(document.querySelector("pre")).toHaveTextContent("--limo-spring: cubic-bezier(0.22, 1.65")
  await user.click(screen.getByRole("button", { name: "Reset" }))
  expect(document.querySelector("pre")).not.toHaveTextContent("1.65")
})
it("searches by keyboard, including within grouped results", async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.keyboard("{Control>}k{/Control}")
  const input = await screen.findByRole("combobox", { name: "Search components…" })
  await user.type(input, "File Dropzone")
  await user.keyboard("{ArrowDown}{Enter}")
  expect(await screen.findByRole("heading", { name: "File Dropzone" })).toBeVisible()
})

it("compares the standalone workflow surface without sharing graph state", async () => {
  history.replaceState(null, "", "/#/playground")
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole("button", { name: "Compare" }))
  await user.click(screen.getByRole("button", { name: "Preferences" }))
  await user.click(await screen.findByRole("menuitem", { name: "Workflow Surface" }))
  const examples = screen.getAllByRole("group", { name: "Workflow surface" })
  expect(examples).toHaveLength(3)
  await user.click(within(examples[0]).getByRole("button", { name: "Connect from Draft" }))
  await user.click(within(examples[0]).getByRole("button", { name: "Publish" }))
  expect(screen.getAllByText("Draft → Publish")).toHaveLength(1)
})
