import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Field } from "../src/controls/fields.js"
import {
  CurrencyField,
  NumberField,
  PasswordField,
  PhoneField,
  RangeSlider,
  SearchField,
  TagInput,
} from "../src/foundations/inputs.js"

describe("SearchField", () => {
  it("clears search with the clear button and Escape, then handles a form reset", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Search documentation">
        <Field label="Filter">
          <SearchField name="query" defaultValue="guides" onValueChange={change} />
        </Field>
        <button type="reset">Restore</button>
      </form>,
    )
    const input = screen.getByRole("searchbox", { name: "Filter" })
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(input).toHaveValue("")
    expect(input).toHaveFocus()
    await user.type(input, "charts{Escape}")
    expect(input).toHaveValue("")
    expect(change).toHaveBeenLastCalledWith("")
    await user.click(screen.getByRole("button", { name: "Restore" }))
    expect(input).toHaveValue("guides")
  })

  it("does not change a controlled value until its owner accepts the clear request", async () => {
    const change = vi.fn()
    render(<SearchField aria-label="Search" value="kept" onValueChange={change} />)
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("kept")
    expect(change).toHaveBeenCalledExactlyOnceWith("")
  })
})

describe("PasswordField", () => {
  it("toggles password visibility via the keyboard and keeps the same submitted value", async () => {
    const user = userEvent.setup()
    render(
      <form aria-label="Account">
        <Field label="Password">
          <PasswordField name="password" defaultValue="example passphrase" autoComplete="new-password" />
        </Field>
      </form>,
    )
    const input = screen.getByLabelText("Password")
    expect(input).toHaveAttribute("type", "password")
    expect(input).toHaveAttribute("autocomplete", "new-password")
    await user.tab()
    await user.tab()
    await user.keyboard(" ")
    const trigger = screen.getByRole("button", { name: "Show password", pressed: true })
    expect(trigger).toHaveFocus()
    expect(input).toHaveAttribute("type", "text")
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("password")).toBe(
      "example passphrase",
    )
    await user.keyboard("{Enter}")
    expect(trigger).toHaveAttribute("aria-pressed", "false")
    expect(input).toHaveAttribute("type", "password")
  })
})

describe("NumberField and CurrencyField", () => {
  it("honors min, max and step for arrows and submits the raw number", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Booking">
        <Field label="Guests">
          <NumberField name="quantity" min={0} max={8} step={2} defaultValue={6} onValueChange={change} />
        </Field>
      </form>,
    )
    const input = screen.getByRole("textbox", { name: "Guests" })
    await user.click(input)
    await user.keyboard("{ArrowUp}{ArrowUp}")
    expect(input).toHaveValue("8")
    expect(change.mock.lastCall?.[0]).toBe(8)
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("quantity")).toBe("8")
    await user.click(screen.getByRole("button", { name: "Decrease value" }))
    expect(input).toHaveValue("6")
  })

  it("formats localized currency and submits an unformatted value", () => {
    render(
      <form aria-label="Invoice">
        <CurrencyField
          aria-label="Amount"
          locale="de-DE"
          currency="EUR"
          name="amount"
          defaultValue={1234.5}
        />
      </form>,
    )
    expect(screen.getByRole("textbox", { name: "Amount" })).toHaveValue("1.234,50\u00a0€")
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("amount")).toBe("1234.5")
    expect(screen.queryByRole("button", { name: "Increase value" })).not.toBeInTheDocument()
  })
})

describe("PhoneField", () => {
  it("uses the phone keyboard and preserves punctuation and leading zeroes", async () => {
    render(<PhoneField aria-label="Mobile" />)
    const input = screen.getByRole("textbox", { name: "Mobile" })
    await userEvent.type(input, "+44 (0) 20 7946 0958")
    expect(input).toHaveAttribute("type", "tel")
    expect(input).toHaveAttribute("inputmode", "tel")
    expect(input).toHaveAttribute("autocomplete", "tel")
    expect(input).toHaveValue("+44 (0) 20 7946 0958")
  })
})

describe("TagInput", () => {
  it("adds trimmed unique tags, submits repeated entries and supports keyboard removal", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Project">
        <TagInput
          label="Topics"
          name="topic"
          defaultValue={["design"]}
          onValueChange={change}
          maxTags={3}
        />
      </form>,
    )
    const input = screen.getByRole("textbox", { name: "Topics" })
    await user.type(input, "   charts  {Enter}")
    await user.type(input, "charts{Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith(["design", "charts"])
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("topic")).toEqual([
      "design",
      "charts",
    ])
    await user.clear(input)
    await user.keyboard("{Backspace}")
    expect(change).toHaveBeenLastCalledWith(["design"])
    await user.click(screen.getByRole("button", { name: "Remove design" }))
    expect(change).toHaveBeenLastCalledWith([])
    expect(input).toHaveFocus()
  })

  it("respects the tag limit, restores default tags on reset, and excludes disabled entries", async () => {
    const user = userEvent.setup()
    const view = (disabled = false) => (
      <form aria-label="Project">
        <TagInput label="Topics" name="topic" defaultValue={["design"]} maxTags={1} disabled={disabled} />
        <button type="reset">Restore</button>
      </form>
    )
    const { rerender } = render(view())
    await user.type(screen.getByRole("textbox", { name: "Topics" }), "charts{Enter}")
    expect(screen.queryByRole("button", { name: "Remove charts" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Remove design" }))
    await user.type(screen.getByRole("textbox", { name: "Topics" }), "{Enter}")
    expect(screen.getByRole("button", { name: "Remove charts" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Restore" }))
    expect(screen.getByRole("button", { name: "Remove design" })).toBeVisible()
    rerender(view(true))
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("topic")).toEqual([])
    expect(screen.getByRole("textbox", { name: "Topics" })).toBeDisabled()
  })
})

describe("RangeSlider", () => {
  it("renders two labeled thumbs and supports independent keyboard movement with a gap", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <RangeSlider
        label="Price"
        lowerLabel="Minimum price"
        upperLabel="Maximum price"
        defaultValue={[10, 30]}
        min={0}
        max={50}
        step={5}
        minStepsBetweenValues={2}
        onValueChange={change}
      />,
    )
    const start = screen.getByRole("slider", { name: "Minimum price" })
    const end = screen.getByRole("slider", { name: "Maximum price" })
    expect(start).toHaveValue("10")
    expect(end).toHaveValue("30")
    await act(async () => start.focus())
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}")
    await waitFor(() => expect(start).toHaveValue("20"))
    expect(end).toHaveValue("30")
    await user.tab()
    expect(end).toHaveFocus()
    await user.keyboard("{End}")
    expect(change.mock.lastCall?.[0]).toEqual([20, 50])
  })
})
