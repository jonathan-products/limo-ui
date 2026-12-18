import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Cascader, type CascaderOption } from "@limo-ui/react"

const options = [
  {
    value: "north",
    label: "North",
    children: [
      {
        value: "central",
        label: "Central",
        children: [
          { value: "closed", label: "Closed city", disabled: true },
          { value: "city", label: "Springfield" },
        ],
      },
    ],
  },
  {
    value: "south",
    label: "South",
    children: [
      {
        value: "central",
        label: "Central",
        children: [
          { value: "city", label: "Springfield" },
          { value: "lake", label: "Lakeside" },
        ],
      },
    ],
  },
  { value: "closed", label: "Closed region", disabled: true },
] satisfies readonly CascaderOption[]

const trigger = () => screen.getByRole("button", { name: /^Location:/ })
const dialog = () => screen.getByRole("dialog", { name: "Location" })
const button = (name: string | RegExp) => within(dialog()).getByRole("button", { name })

describe("Cascader", () => {
  it("commits only the leaf and returns focus with its full path", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<Cascader label="Location" options={options} onValueChange={change} />)
    await user.tab()
    expect(trigger()).toHaveFocus()
    await user.keyboard("{Enter}")
    await waitFor(() => expect(button("North")).toHaveFocus())
    await user.keyboard("{ArrowRight}")
    expect(button("Central")).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(button("Springfield")).toHaveFocus()
    expect(button("Closed city")).toBeDisabled()
    expect(change).not.toHaveBeenCalled()
    await user.keyboard("{Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith(["north", "central", "city"])
    await waitFor(() => expect(trigger()).toHaveFocus())
    expect(trigger()).toHaveTextContent("North / Central / Springfield")
  })

  it("discards a browsed path with Escape and discards stale descendants on a different branch", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <Cascader
        label="Location"
        options={options}
        defaultValue={["north", "central", "city"]}
        onValueChange={change}
      />,
    )
    await user.click(trigger())
    expect(button("Springfield")).toHaveAttribute("aria-current", "true")
    await user.click(button("South"))
    expect(within(dialog()).queryByRole("button", { name: "Springfield" })).toBeNull()
    await user.click(button("Central"))
    expect(button("Springfield")).not.toHaveAttribute("aria-current")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger()).toHaveFocus())
    expect(trigger()).toHaveTextContent("North / Central / Springfield")
    expect(change).not.toHaveBeenCalled()

    await user.click(trigger())
    await user.click(button("South"))
    await user.click(button("Central"))
    await user.click(button("Springfield"))
    expect(change).toHaveBeenCalledExactlyOnceWith(["south", "central", "city"])
    expect(trigger()).toHaveTextContent("South / Central / Springfield")
  })

  it("requests a controlled value without displaying it until accepted", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (value: readonly string[] | null) => (
      <Cascader
        label="Location"
        options={options}
        value={value}
        onValueChange={change}
        placeholder="Pick a city"
      />
    )
    const { rerender } = render(view(["south", "central", "lake"]))
    await user.click(trigger())
    await user.click(button("North"))
    await user.click(button("Central"))
    await user.click(button("Springfield"))
    expect(change).toHaveBeenCalledExactlyOnceWith(["north", "central", "city"])
    expect(trigger()).toHaveTextContent("South / Central / Lakeside")
    rerender(view(["north", "central", "city"]))
    expect(trigger()).toHaveTextContent("North / Central / Springfield")
    rerender(view(null))
    expect(trigger()).toHaveTextContent("Pick a city")
  })

  it("walks visible ancestors in RTL and never commits from navigation or Cancel", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <div dir="rtl">
        <Cascader label="Location" options={options} onValueChange={change} />
      </div>,
    )
    await user.click(trigger())
    await waitFor(() => expect(button("North")).toHaveFocus())
    await user.keyboard("{ArrowLeft}")
    expect(button("Central")).toHaveFocus()
    await user.keyboard("{ArrowRight}")
    expect(button("North")).toHaveFocus()
    expect(within(dialog()).queryByRole("button", { name: "Central" })).toBeNull()
    expect(button("Closed region")).toBeDisabled()
    await user.click(button("Cancel"))
    expect(change).not.toHaveBeenCalled()
    await waitFor(() => expect(trigger()).toHaveFocus())
  })

  it("keeps focus in a visible column when options disappear during browsing", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (items: readonly CascaderOption[]) => (
      <Cascader
        label="Location"
        options={items}
        value={["south", "central", "lake"]}
        onValueChange={change}
      />
    )
    const { rerender } = render(view(options))
    await user.click(trigger())
    await user.click(button("North"))
    await user.click(button("Central"))
    expect(button("Springfield")).toHaveFocus()

    const remaining = options.slice(1)
    const updated = [
      {
        ...options[0],
        children: [
          { value: "central", label: "Central", children: [{ value: "river", label: "Riverside" }] },
        ],
      },
      ...remaining,
    ]
    rerender(view(updated))
    expect(button("Riverside")).toHaveFocus()

    rerender(view(remaining))
    expect(button("South")).toHaveFocus()
    expect(within(dialog()).queryByRole("button", { name: "Riverside" })).toBeNull()
    expect(trigger()).toHaveTextContent("South / Central / Lakeside")
    expect(change).not.toHaveBeenCalled()

    rerender(view([]))
    expect(button("Cancel")).toHaveFocus()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger()).toHaveFocus())
  })

  it("closes when disabled during browsing and preserves the last committed path", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (disabled = false) => (
      <Cascader
        label="Location"
        options={options}
        defaultValue={["south", "central", "lake"]}
        disabled={disabled}
        onValueChange={change}
      />
    )
    const { rerender } = render(view())
    await user.click(trigger())
    await user.click(button("North"))
    await user.click(button("Central"))
    expect(button("Springfield")).toHaveFocus()
    rerender(view(true))
    expect(trigger()).toBeDisabled()
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Location" })).toBeNull())
    expect(change).not.toHaveBeenCalled()
    expect(trigger()).toHaveTextContent("South / Central / Lakeside")
    rerender(view())
    expect(screen.queryByRole("dialog", { name: "Location" })).toBeNull()
  })

  it("gives an empty popup a usable focus target and supports disabling the trigger", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Cascader label="Location" options={[]} />)
    await user.click(trigger())
    expect(within(dialog()).getByText("No options available")).toBeVisible()
    await waitFor(() => expect(button("Cancel")).toHaveFocus())
    await user.keyboard("{Escape}")
    rerender(<Cascader label="Location" options={options} disabled />)
    expect(trigger()).toBeDisabled()
  })
})
