import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { App } from "../site/App"

// Exercise the integrated shell without shipping an unfinished product.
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
        View,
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
  await user.click(screen.getByRole("link", { name: "Linear" }))
  const input = await screen.findByRole("textbox", { name: "Email" })
  expect(location.hash).toBe("#/cases/linear")
  expect(document.title).toBe("Linear · Limo UI")
  expect(screen.getByRole("link", { name: "Cases" })).toHaveAttribute("href", "#/cases")
  await user.type(input, "draft")
  const source = screen.getByRole("button", { name: "Source" })
  await user.click(source)
  const drawer = within(await screen.findByRole("dialog", { name: "Source code" }))
  expect(drawer.getByRole("link", { name: "Input" })).toHaveAttribute("href", "#/components/Input")
  await waitFor(() =>
    expect(document.querySelector("code")).toHaveTextContent('import { Input } from "@limo-ui/react"'),
  )
  await user.selectOptions(drawer.getByLabelText("Source file"), "1")
  await waitFor(() => expect(document.querySelector("code")).toHaveTextContent("<b>example</b>"))
  expect(document.querySelector("code b")).toBeNull()
  await user.keyboard("{Escape}")
  await waitFor(() => expect(source).toHaveFocus())
  expect(input).toHaveValue("draft")
  await user.click(source)
  await user.click(await screen.findByRole("link", { name: "Input" }))
  expect(await screen.findByRole("heading", { level: 1, name: "Input" })).toBeVisible()
})
