import { readFileSync } from "node:fs"
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, expect, it, vi } from "vitest"
import { Input, Textarea, ChatComposer } from "../src/index.js"
import TeamAccessExample from "../site/examples/TeamAccess.js"

// Apply the shipped sheets in their actual order, including styles for body portals.
beforeAll(() => {
  const entry = readFileSync("src/styles.css", "utf8")
  const sheet = document.createElement("style")
  sheet.textContent = entry.replace(/@import "(.+?)";/g, (_, path) => readFileSync("src/" + path, "utf8"))
  document.head.append(sheet)
  return () => sheet.remove()
})

it("shows the same focus ring on fields and the composer, including the error color", () => {
  render(
    <>
      <Input aria-label="Name" />
      <Textarea aria-label="Details" aria-invalid="true" />
      <ChatComposer onSend={vi.fn()} />
    </>,
  )
  for (const name of ["Name", "Details", "Message"]) {
    const field = screen.getByLabelText(name)
    act(() => field.focus())
    const surface = field.closest(".limo-composer") ?? field
    const style = getComputedStyle(surface)
    expect(style.boxShadow).toContain("var(--limo-ring)")
    expect(style.transform).toBe("none")
    if (name === "Details") expect(style.getPropertyValue("--limo-ring")).toBe("var(--limo-danger)")
  }
})

it.each([
  ["bottom", "0px", "-5px"],
  ["top", "0px", "5px"],
  ["right", "-5px", "0px"],
  ["left", "5px", "0px"],
])("opens toward the anchor when collision handling chooses %s", (side, x, y) => {
  const { container } = render(
    <div className="limo-positioner">
      <div className="limo-overlay limo-menu" data-side={side} data-starting-style="" />
      <div className="limo-select-popup" data-side={side} data-starting-style="" />
    </div>,
  )
  for (const popup of container.querySelectorAll("[data-side]")) {
    const style = getComputedStyle(popup)
    expect(style.transformOrigin).toBe("var(--transform-origin)")
    expect(style.getPropertyValue("--limo-popup-x")).toBe(x)
    expect(style.getPropertyValue("--limo-popup-y")).toBe(y)
    expect(style.transform).toContain("scale(0.95)")
  }
})

it("styles the real Team Access picker, identifies the selected role and updates the trigger", async () => {
  const user = userEvent.setup()
  render(<TeamAccessExample />)
  const trigger = screen.getByRole("combobox", { name: "Role for James Wilson" })
  await user.click(trigger)
  const list = await screen.findByRole("listbox")
  const popup = list.closest(".limo-select-popup")!
  await waitFor(() => expect(popup).not.toHaveAttribute("data-starting-style"))
  const panel = getComputedStyle(popup)
  expect(panel.borderRadius).toBe("var(--limo-radius-lg)")
  expect(panel.boxShadow).toBe("var(--limo-shadow-lg)")
  expect(panel.transition).toContain("var(--limo-spring)")
  const selected = within(list).getByRole("option", { selected: true, name: "Editor" })
  expect(selected.querySelector("svg")).toBeInTheDocument()
  expect(getComputedStyle(trigger.querySelector(".limo-select-icon")!).transform).toBe("rotate(180deg)")
  await user.click(within(list).getByRole("option", { name: "Admin" }))
  expect(trigger).toHaveTextContent("Admin")
  await user.click(trigger)
  const admin = await screen.findByRole("option", { selected: true, name: "Admin" })
  await waitFor(() => expect(admin).toBeVisible())
})

it("shows the first keyboard frame before Base UI removes the starting style", () => {
  const { container } = render(
    <div className="limo-positioner">
      <div className="limo-overlay limo-menu" data-limo-instant="" data-starting-style="" />
      <div className="limo-select-popup" data-limo-instant="" data-starting-style="" />
    </div>,
  )
  for (const popup of container.querySelectorAll("[data-limo-instant]")) {
    const style = getComputedStyle(popup)
    expect(style.opacity).toBe("1")
    expect(style.transform).toBe("none")
    expect(style.transition).toBe("none")
  }
})
