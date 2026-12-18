import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  Autocomplete,
  ColorPicker,
  Combobox,
  EmojiPicker,
  FilterChips,
  Listbox,
  MultiSelect,
  Rating,
  SeatMap,
} from "../src/foundations/selection"

const colors = [
  { value: "amber", label: "Amber" },
  { value: "blue", label: "Blue" },
  { value: "mint", label: "Mint", disabled: true },
]

it("selects an available listbox option and submits its value", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <form data-testid="form">
      <Listbox label="Color" name="color" options={colors} defaultValue="amber" onValueChange={change} />
    </form>,
  )
  const listbox = screen.getByRole<HTMLSelectElement>("listbox", { name: "Color" })
  await user.selectOptions(listbox, "blue")
  await user.selectOptions(listbox, "mint")
  expect(listbox).toHaveValue("blue")
  expect(change).toHaveBeenCalledExactlyOnceWith("blue")
  expect(new FormData(screen.getByTestId<HTMLFormElement>("form")).get("color")).toBe("blue")
})

it("filters options in the combobox and commits the keyboard selection", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<Combobox label="Color" options={colors} onValueChange={change} />)
  const input = screen.getByRole("combobox", { name: "Color" })
  await user.type(input, "bl")
  expect(await screen.findByRole("option", { name: "Blue" })).toBeVisible()
  expect(screen.queryByRole("option", { name: "Amber" })).toBeNull()
  await user.keyboard("{ArrowDown}{Enter}")
  expect(change).toHaveBeenCalledWith("blue")
  expect(input).toHaveValue("Blue")
})

it("accepts arbitrary autocomplete text and can finish a suggestion", async () => {
  const user = userEvent.setup()
  render(<Autocomplete label="Search" options={["Accessibility", "Motion"]} />)
  const input = screen.getByRole("combobox", { name: "Search" })
  await user.type(input, "Custom phrase")
  expect(input).toHaveValue("Custom phrase")
  await user.clear(input)
  await user.type(input, "Mo")
  await user.click(await screen.findByRole("option", { name: "Motion" }))
  expect(input).toHaveValue("Motion")
})

it("adds and removes multi-select values", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<MultiSelect label="Colors" options={colors} defaultValue={["amber"]} onValueChange={change} />)
  await user.type(screen.getByRole("combobox", { name: "Colors" }), "Bl")
  await user.click(await screen.findByRole("option", { name: "Blue" }))
  expect(change).toHaveBeenLastCalledWith(["amber", "blue"])
  await user.click(screen.getByRole("button", { name: "Remove Amber" }))
  expect(change).toHaveBeenLastCalledWith(["blue"])
})

it("validates swatches and emits a canonical color", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <ColorPicker
      label="Theme color"
      defaultValue="invalid"
      colors={[
        { label: "Coral", value: "#F65" },
        { label: "Invalid swatch", value: "invalid" },
      ]}
      onValueChange={change}
    />,
  )
  expect(screen.queryByRole("button", { name: "Invalid swatch" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Coral" }))
  expect(screen.getByLabelText("Theme color")).toHaveValue("#ff6655")
  expect(change).toHaveBeenCalledExactlyOnceWith("#ff6655")
})

it("sets a rating with native arrow navigation", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<Rating label="Quality" max={3} defaultValue={1} onValueChange={change} />)
  const group = screen.getByRole("group", { name: "Quality" })
  const first = within(group).getByRole("radio", { name: "1 of 3" })
  first.focus()
  await user.keyboard("{ArrowRight}")
  expect(within(group).getByRole("radio", { name: "2 of 3" })).toBeChecked()
  expect(change).toHaveBeenCalledWith(2)
})

it("searches emoji by name, selects one and returns focus", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  render(<EmojiPicker label="Add reaction" onSelect={select} />)
  const trigger = screen.getByRole("button", { name: "Add reaction" })
  await user.click(trigger)
  const search = await screen.findByRole("searchbox", { name: "Search emoji" })
  await user.type(search, "party")
  expect(screen.queryByRole("button", { name: "Thumbs up" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Party popper" }))
  expect(select).toHaveBeenCalledWith({ glyph: "🎉", label: "Party popper" })
  expect(trigger).toHaveFocus()
})

it("keeps unavailable seats unavailable, limits quantity and supports keyboard removal", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(
    <SeatMap
      label="Theater"
      rows={[
        {
          label: "A",
          seats: [
            { id: "a1", label: "A1" },
            { id: "a2", label: "A2", status: "reserved" },
            { id: "a3", label: "A3" },
          ],
        },
      ]}
      maxSelected={1}
      onValueChange={change}
    />,
  )
  const a1 = screen.getByRole("button", { name: "A1" })
  const a2 = screen.getByRole("button", { name: "A2, reserved" })
  const a3 = screen.getByRole("button", { name: "A3" })
  expect(a2).toBeDisabled()
  await user.click(a1)
  expect(a1).toHaveAttribute("aria-pressed", "true")
  expect(a3).toBeDisabled()
  await user.keyboard(" ")
  expect(a1).toHaveAttribute("aria-pressed", "false")
  expect(a3).toBeEnabled()
  expect(change.mock.calls).toEqual([[["a1"]], [[]]])
})

it("moves focus to a surviving filter after removal", async () => {
  const user = userEvent.setup()
  const { rerender } = render(
    <FilterChips
      label="Active filters"
      filters={[
        { id: "one", label: "One" },
        { id: "two", label: "Two" },
      ]}
      onRemove={() => {}}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Remove One" }))
  rerender(
    <FilterChips label="Active filters" filters={[{ id: "two", label: "Two" }]} onRemove={() => {}} />,
  )
  expect(screen.getByRole("button", { name: "Remove Two" })).toHaveFocus()
})

it("dismisses an open emoji picker when disabled and stays closed on re-enable", async () => {
  const user = userEvent.setup()
  const onSelect = vi.fn()
  const { rerender } = render(<EmojiPicker onSelect={onSelect} />)
  await user.click(screen.getByRole("button", { name: "Choose emoji" }))
  expect(await screen.findByRole("searchbox")).toBeVisible()
  rerender(<EmojiPicker disabled onSelect={onSelect} />)
  expect(screen.queryByRole("searchbox")).toBeNull()
  rerender(<EmojiPicker onSelect={onSelect} />)
  expect(screen.queryByRole("searchbox")).toBeNull()
  expect(onSelect).not.toHaveBeenCalled()
})
