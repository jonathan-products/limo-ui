import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TransferList } from "@limo-ui/react"

const options = [
  { label: "Build logs", value: "logs" },
  { label: "Preview reports", value: "reports" },
  { label: "Release notes", value: "notes" },
  { label: "Protected policy", value: "policy", disabled: true },
]

function setup() {
  const available = within(screen.getByRole("group", { name: "Available" }))
  const included = within(screen.getByRole("group", { name: "Included" }))
  return { available, included }
}

describe("TransferList", () => {
  it("moves visible checked items in both directions and keeps a keyboard target", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <TransferList
        label="Review artifacts"
        options={options}
        defaultValue={["notes"]}
        onValueChange={onValueChange}
      />,
    )
    const { available, included } = setup()
    const include = available.getByRole("button", { name: "Include selected" })
    expect(include).toBeDisabled()
    const reports = available.getByRole("checkbox", { name: "Preview reports" })
    reports.focus()
    await user.keyboard(" ")
    expect(reports).toBeChecked()
    await user.tab()
    expect(include).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(onValueChange).toHaveBeenLastCalledWith(["reports", "notes"])
    expect(available.getByRole("searchbox")).toHaveFocus()
    expect(available.queryByRole("checkbox", { name: "Preview reports" })).toBeNull()
    expect(included.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()
    await user.click(included.getByRole("checkbox", { name: "Preview reports" }))
    await user.click(included.getByRole("button", { name: "Remove selected" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["notes"])
    expect(included.getByRole("searchbox")).toHaveFocus()
    expect(available.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()
  })

  it("keeps searches independent and transfers only checked items shown by the current search", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <TransferList
        label="Review artifacts"
        options={options}
        defaultValue={["notes"]}
        onValueChange={onValueChange}
      />,
    )
    const { available, included } = setup()
    expect(available.getByRole("checkbox", { name: "Protected policy" })).toBeDisabled()
    await user.click(available.getByRole("checkbox", { name: "Build logs" }))
    await user.type(available.getByRole("searchbox"), "report")
    const include = available.getByRole("button", { name: "Include selected" })
    expect(include).toBeDisabled()
    await user.click(available.getByRole("checkbox", { name: "Preview reports" }))
    await user.type(included.getByRole("searchbox"), "notes")
    await user.click(include)
    expect(onValueChange).toHaveBeenLastCalledWith(["reports", "notes"])
    expect(available.getByText("No matches")).toBeInTheDocument()
    expect(available.getByRole("searchbox")).toHaveValue("report")
    expect(included.getByRole("searchbox")).toHaveValue("notes")
    expect(included.queryByRole("checkbox", { name: "Preview reports" })).toBeNull()
    await user.clear(available.getByRole("searchbox"))
    expect(available.getByRole("checkbox", { name: "Build logs" })).toBeChecked()
  })

  it("honors a controlled veto and clears drafts only when the owner moves the item", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const view = (value: readonly string[]) => (
      <TransferList
        label="Review artifacts"
        options={options}
        value={value}
        onValueChange={onValueChange}
      />
    )
    const { rerender } = render(view(["notes"]))
    const { available, included } = setup()
    await user.click(available.getByRole("checkbox", { name: "Preview reports" }))
    await user.click(available.getByRole("button", { name: "Include selected" }))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["reports", "notes"])
    expect(available.getByRole("checkbox", { name: "Preview reports" })).toBeChecked()
    expect(included.queryByRole("checkbox", { name: "Preview reports" })).toBeNull()
    rerender(view(["reports", "notes"]))
    expect(included.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()
    rerender(view(["notes"]))
    expect(available.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()
  })

  it("uses option order and drops duplicates, unavailable IDs and stale selections", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const view = (items: typeof options) => (
      <TransferList
        label="Review artifacts"
        options={items}
        defaultValue={["policy", "notes", "notes", "missing"]}
        onValueChange={onValueChange}
      />
    )
    const { rerender } = render(view([...options, { label: "Duplicate note", value: "notes" }]))
    const { available, included } = setup()
    expect(included.queryByRole("checkbox", { name: "Duplicate note" })).toBeNull()
    expect(included.getByRole("checkbox", { name: "Protected policy" })).toBeDisabled()
    await user.click(included.getByRole("checkbox", { name: "Release notes" }))
    rerender(view(options.filter(({ value }) => value !== "notes")))
    expect(included.getByRole("button", { name: "Remove selected" })).toBeDisabled()
    rerender(view(options))
    expect(included.getByRole("checkbox", { name: "Release notes" })).not.toBeChecked()
    await user.click(available.getByRole("checkbox", { name: "Build logs" }))
    await user.click(available.getByRole("button", { name: "Include selected" }))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["logs", "notes", "policy"])
  })

  it("labels empty and disabled panels and blocks disabled interaction", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const { rerender } = render(
      <TransferList label="Review artifacts" options={[]} onValueChange={onValueChange} />,
    )
    const { available, included } = setup()
    expect(available.getByText("No available items")).toBeInTheDocument()
    expect(included.getByText("No included items")).toBeInTheDocument()
    rerender(
      <TransferList label="Review artifacts" options={options} disabled onValueChange={onValueChange} />,
    )
    expect(available.getByRole("searchbox")).toBeDisabled()
    expect(available.getByRole("checkbox", { name: "Build logs" })).toBeDisabled()
    const include = available.getByRole("button", { name: "Include selected" })
    expect(include).toBeDisabled()
    await user.click(include)
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
