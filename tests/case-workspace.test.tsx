import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { App } from "../site/App"

// Isolate the shared reader and focus behavior from the domain-specific editors.
vi.mock("../site/cases/registry", async (load) => {
  const registry = await load<typeof import("../site/cases/registry")>()
  const { default: View } = await import("../site/examples/Input")
  const { default: text } = await import("../site/examples/Input.tsx?raw")
  return {
    ...registry,
    available: [
      {
        ...registry.projects[0],
        url: "#/cases/linear",
        loadView: async () => View,
        components: ["Input"],
        files: [
          { path: "Input.tsx", load: async () => text },
          { path: "note.ts", load: async () => 'const label = "<b>example</b>"' },
        ],
      },
    ],
  }
})

it("keeps the running example mounted while exploring source and component docs", async () => {
  vi.spyOn(window, "fetch").mockResolvedValue(new Response(null, { status: 404 }))
  history.replaceState(null, "", "/#/cases")
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole("link", { name: "Linear" }))
  const input = await screen.findByRole("textbox", { name: "Email" })
  expect(location.hash).toBe("#/cases/linear")
  expect(document.title).toBe("Linear · Limo UI")
  expect(screen.getByRole("link", { name: "Cases" })).toHaveAttribute("href", "#/cases")
  await user.type(input, "draft")
  const source = screen.getByRole("button", { name: "Source" })
  await user.click(source)
  const drawer = within(await screen.findByRole("dialog", { name: "Source code" }))
  const selector = drawer.getByLabelText("Source file")
  await waitFor(() => expect(selector).toHaveFocus())
  const wrap = await drawer.findByRole("button", { name: "Wrap lines" })
  expect(wrap).toHaveAttribute("aria-pressed", "true")
  await user.click(wrap)
  const original = drawer.getByRole("region", { name: "Input.tsx" })
  expect(original).toHaveAttribute("data-wrap", "false")
  expect(original).toHaveAttribute("tabindex", "0")
  const docsLink = drawer.getByRole("link", { name: "Input" })
  expect(docsLink).toHaveAttribute("href", "#/components/Input")
  expect(docsLink).toHaveAttribute("target", "_blank")
  expect(docsLink).toHaveAttribute("rel", "noopener")
  await waitFor(() =>
    expect(document.querySelector("code")).toHaveTextContent('import { Input } from "@limo-ui/react"'),
  )
  await user.selectOptions(drawer.getByLabelText("Source file"), "1")
  await waitFor(() => expect(document.querySelector("code")).toHaveTextContent("<b>example</b>"))
  expect(document.querySelector("code b")).toBeNull()
  expect(drawer.getByRole("region", { name: "note.ts" })).toHaveAttribute("data-wrap", "false")
  expect(drawer.queryByRole("region", { name: "Input.tsx" })).toBeNull()
  await user.keyboard("{Escape}")
  await waitFor(() => expect(source).toHaveFocus())
  expect(input).toHaveValue("draft")
})

it("keeps the toolbar usable and reports a rejected workspace import", async () => {
  const { CaseWorkspace } = await import("../site/cases")
  const { available } = await import("../site/cases/registry")
  const entry = {
    ...available[0],
    loadView: async () => {
      throw new Error("missing chunk")
    },
  }
  render(<CaseWorkspace entry={entry} theme={{ dark: false, toggle: vi.fn() }} />)
  expect(screen.getByRole("status")).toHaveTextContent("Loading Linear")
  expect(screen.getByRole("link", { name: "Cases" })).toHaveAttribute("href", "#/cases")
  expect(await screen.findByRole("alert")).toHaveTextContent("Linear")
  expect(screen.getByRole("button", { name: "Reload page" })).toBeEnabled()
  expect(screen.queryByText("missing chunk")).toBeNull()
})
