import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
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

  it("uses each localized search message for the accessible name and placeholder", async () => {
    const user = userEvent.setup()
    render(
      <TransferList
        label="Review artifacts"
        options={options}
        defaultValue={["notes"]}
        messages={{
          searchAvailable: "Find available artifacts",
          searchIncluded: "Find included artifacts",
        }}
      />,
    )
    const { available, included } = setup()
    const search = available.getByRole("searchbox", { name: "Find available artifacts" })
    expect(search).toHaveAttribute("placeholder", "Find available artifacts")
    expect(included.getByRole("searchbox", { name: "Find included artifacts" })).toHaveAttribute(
      "placeholder",
      "Find included artifacts",
    )
    await user.type(search, "report")
    expect(available.getByRole("checkbox", { name: "Preview reports" })).toBeVisible()
    expect(available.queryByRole("checkbox", { name: "Build logs" })).not.toBeInTheDocument()
    await user.clear(search)
    expect(search).toHaveValue("")
    expect(available.getByRole("checkbox", { name: "Build logs" })).toBeVisible()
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

  it("keeps both search inputs from submitting their containing form", async () => {
    const user = userEvent.setup()
    const submit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={submit}>
        <TransferList label="Review artifacts" options={options} defaultValue={["notes"]} />
        <button type="submit">Save changes</button>
      </form>,
    )
    const { available, included } = setup()
    await user.type(available.getByRole("searchbox"), "logs{Enter}")
    await user.type(included.getByRole("searchbox"), "notes{Enter}")
    expect(submit).not.toHaveBeenCalled()
    const compositionWasAllowed = fireEvent.keyDown(included.getByRole("searchbox"), {
      key: "Enter",
      isComposing: true,
    })
    expect(compositionWasAllowed).toBe(true)
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it("clears both drafts after native reset but preserves completed transfers", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <form>
        <TransferList label="Review artifacts" options={options} onValueChange={onValueChange} />
        <button type="reset">Reset form</button>
      </form>,
    )
    const { available, included } = setup()
    const include = available.getByRole("button", { name: "Include selected" })
    const remove = included.getByRole("button", { name: "Remove selected" })
    await user.click(available.getByRole("checkbox", { name: "Release notes" }))
    await user.click(include)
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["notes"])

    const logs = available.getByRole("checkbox", { name: "Build logs" })
    const notes = included.getByRole("checkbox", { name: "Release notes" })
    const searchAvailable = available.getByRole("searchbox")
    const searchIncluded = included.getByRole("searchbox")
    await user.type(searchAvailable, "logs")
    await user.type(searchIncluded, "notes")
    await user.click(logs)
    await user.click(notes)
    const reset = screen.getByRole("button", { name: "Reset form" })
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
    await user.click(reset)
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(logs).toBeChecked()
    expect(notes).toBeChecked()
    expect(include).toBeEnabled()
    expect(remove).toBeEnabled()
    expect(searchAvailable).toHaveValue("logs")
    expect(searchIncluded).toHaveValue("notes")

    act(() => {
      reset.click()
      include.click()
    })
    expect(onValueChange).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(include).toBeDisabled())
    expect(remove).toBeDisabled()
    expect(logs).not.toBeChecked()
    expect(notes).not.toBeChecked()
    expect(searchAvailable).toHaveValue("")
    expect(searchIncluded).toHaveValue("")
    await user.click(include)
    await user.click(remove)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(included.getByRole("checkbox", { name: "Release notes" })).toBeInTheDocument()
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
