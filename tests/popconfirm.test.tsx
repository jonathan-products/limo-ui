import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { Popconfirm } from "@limo-ui/react"

const title = "Remove draft?"
const trigger = () => screen.getByRole("button", { name: "Remove draft" })
const surface = () => screen.getByRole("dialog", { name: title })

describe("Popconfirm", () => {
  it("opens with Cancel focused and returns to the trigger when cancelled", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Popconfirm
        trigger={<button>Remove draft</button>}
        title={title}
        description="The draft will be removed from your list."
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
      />,
    )
    await user.tab()
    expect(trigger()).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(surface()).toHaveAccessibleDescription("The draft will be removed from your list.")
    await waitFor(() => expect(within(surface()).getByRole("button", { name: "Cancel" })).toHaveFocus())
    await user.keyboard("{Enter}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(trigger()).toHaveFocus())
    expect(onConfirm).not.toHaveBeenCalled()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it("signals only an explicit confirmation and does not submit a containing form", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const submit = vi.fn()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Popconfirm
          trigger={<button>Remove draft</button>}
          title={title}
          cancelLabel="Keep draft"
          confirmLabel="Remove it"
          confirmVariant="danger"
          onConfirm={onConfirm}
        />
      </form>,
    )
    await user.click(trigger())
    const cancel = within(surface()).getByRole("button", { name: "Keep draft" })
    const confirm = within(surface()).getByRole("button", { name: "Remove it" })
    expect(confirm).toHaveAttribute("data-variant", "danger")
    expect(confirm).toHaveAttribute("type", "button")
    await waitFor(() => expect(cancel).toHaveFocus())
    expect(onConfirm).not.toHaveBeenCalled()
    await user.tab()
    expect(confirm).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(submit).not.toHaveBeenCalled()
    await waitFor(() => expect(trigger()).toHaveFocus())
  })

  it("treats Escape and pointer dismissal as cancellation without stealing outside focus", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(
      <>
        <Popconfirm trigger={<button>Remove draft</button>} title={title} onConfirm={onConfirm} />
        <button>Outside</button>
      </>,
    )
    await user.click(trigger())
    await waitFor(() => expect(within(surface()).getByRole("button", { name: "Cancel" })).toHaveFocus())
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(trigger()).toHaveFocus())
    await user.click(trigger())
    expect(surface()).toBeVisible()
    const outside = screen.getByRole("button", { name: "Outside" })
    await user.click(outside)
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(outside).toHaveFocus()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("requests visibility changes and waits for a controlled host to apply them", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()
    const view = (open: boolean) => (
      <Popconfirm
        trigger={<button>Remove draft</button>}
        title={title}
        onConfirm={onConfirm}
        open={open}
        onOpenChange={onOpenChange}
      />
    )
    const { rerender } = render(view(false))
    await user.click(trigger())
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.queryByRole("dialog")).toBeNull()
    rerender(view(true))
    await user.click(within(surface()).getByRole("button", { name: "Confirm" }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(surface()).toBeVisible()
    rerender(view(false))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("allows one confirmation while a controlled host leaves the popup open and unlocks after reopening", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()
    const view = (open: boolean) => (
      <Popconfirm
        trigger={<button>Remove draft</button>}
        title={title}
        onConfirm={onConfirm}
        open={open}
        onOpenChange={onOpenChange}
      />
    )
    const { rerender } = render(view(true))
    const confirm = within(surface()).getByRole("button", { name: "Confirm" })
    await user.click(confirm)
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(surface()).toBeVisible()
    act(() => confirm.click())
    await user.keyboard("{Enter}")
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(confirm).toHaveAttribute("aria-disabled", "true")
    expect(confirm).toHaveFocus()

    await user.tab({ shift: true })
    expect(within(surface()).getByRole("button", { name: "Cancel" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(onOpenChange.mock.calls).toEqual([[false], [false]])
    expect(onConfirm).toHaveBeenCalledOnce()

    rerender(view(false))
    rerender(view(true))
    const reopened = within(surface()).getByRole("button", { name: "Confirm" })
    expect(reopened).not.toHaveAttribute("aria-disabled")
    await user.click(reopened)
    expect(onConfirm).toHaveBeenCalledTimes(2)
    expect(onOpenChange.mock.calls).toEqual([[false], [false], [false]])
  })

  it("guards two immediate activations in the same opening before React flushes", () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Popconfirm
        trigger={<button>Remove draft</button>}
        title={title}
        open
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
      />,
    )
    const confirm = within(surface()).getByRole("button", { name: "Confirm" })
    act(() => {
      confirm.click()
      confirm.click()
    })
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onOpenChange.mock.calls).toEqual([[false]])
  })

  it("supports default-open visibility, a requested placement, and a custom focus return target", async () => {
    const user = userEvent.setup()
    const destination = createRef<HTMLButtonElement>()
    render(
      <>
        <button ref={destination}>Return to draft list</button>
        <Popconfirm
          trigger={<button>Remove draft</button>}
          title={title}
          onConfirm={vi.fn()}
          defaultOpen
          side="top"
          finalFocus={destination}
        />
      </>,
    )
    expect(surface()).toHaveAttribute("data-side", "top")
    await waitFor(() => expect(within(surface()).getByRole("button", { name: "Cancel" })).toHaveFocus())
    await user.keyboard("{Escape}")
    await waitFor(() => expect(destination.current).toHaveFocus())
  })
})
