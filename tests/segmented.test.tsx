import { createRef, useLayoutEffect } from "react"
import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Segmented, Field } from "@limo-ui/react"

const options = [
  { value: "compact", label: "Compact" },
  { value: "adaptive", label: "Adaptive", disabled: true },
  { value: "comfortable", label: <span>Comfortable reading</span> },
]

describe("Segmented", () => {
  it("provides a named one-of-many control and retains form values and pointer selection", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const ref = createRef<HTMLDivElement>()
    render(
      <form aria-label="Preferences">
        <Segmented
          ref={ref}
          aria-label="Density"
          name="density"
          options={options}
          defaultValue="compact"
          onValueChange={change}
        />
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Preferences" })
    const group = screen.getByRole("radiogroup", { name: "Density" })
    expect(group).toBe(ref.current)
    expect(group).toHaveClass("limo-segmented")
    expect(within(group).getAllByRole("radio")).toHaveLength(3)
    expect(within(group).getByRole("radio", { name: "Compact" })).toBeChecked()
    expect(new FormData(form).get("density")).toBe("compact")
    expect(within(group).getByRole("radio", { name: "Adaptive" })).toHaveAttribute("aria-disabled", "true")
    await user.click(within(group).getByText("Comfortable reading"))
    expect(within(group).getByRole("radio", { name: "Comfortable reading" })).toBeChecked()
    expect(new FormData(form).get("density")).toBe("comfortable")
    expect(change).toHaveBeenCalledExactlyOnceWith("comfortable", expect.any(Object))
  })

  it("uses the current radio keyboard behavior and skips disabled choices", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <Segmented aria-label="Density" options={options} defaultValue="compact" onValueChange={change} />,
    )
    const compact = screen.getByRole("radio", { name: "Compact" })
    const comfortable = screen.getByRole("radio", { name: "Comfortable reading" })
    await user.tab()
    expect(compact).toHaveFocus()
    await user.keyboard("{ArrowRight}")
    expect(comfortable).toHaveFocus()
    expect(comfortable).toBeChecked()
    await user.keyboard("{ArrowLeft}")
    expect(compact).toHaveFocus()
    expect(compact).toBeChecked()
    expect(change.mock.calls.map(([value]) => value)).toEqual(["comfortable", "compact"])
  })

  it("follows an inherited direction and respects a local override", async () => {
    const user = userEvent.setup()
    const view = (dir?: "ltr" | "rtl") => (
      <div dir="rtl">
        <Segmented
          dir={dir}
          aria-label="Density"
          options={[...options, { value: "spacious", label: "Spacious" }]}
          defaultValue="comfortable"
        />
      </div>
    )
    const { rerender } = render(view())
    await user.tab()
    expect(screen.getByRole("radio", { name: "Comfortable reading" })).toHaveFocus()
    await user.keyboard("{ArrowLeft}")
    expect(screen.getByRole("radio", { name: "Spacious" })).toHaveFocus()
    rerender(view("ltr"))
    await user.keyboard("{ArrowLeft}")
    expect(screen.getByRole("radio", { name: "Comfortable reading" })).toHaveFocus()
  })

  it("uses a new explicit direction for a key dispatched during its first render commit", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    function View({ dir }: { dir?: "ltr" }) {
      useLayoutEffect(() => {
        if (dir) {
          screen
            .getByRole("radio", { name: "Comfortable reading" })
            .dispatchEvent(
              new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
            )
        }
      }, [dir])
      return (
        <div dir="rtl">
          <Segmented
            dir={dir}
            aria-label="Density"
            options={[...options, { value: "spacious", label: "Spacious" }]}
            value="comfortable"
            onValueChange={change}
          />
        </div>
      )
    }

    const { rerender } = render(<View />)
    await user.tab()
    const comfortable = screen.getByRole("radio", { name: "Comfortable reading" })
    expect(comfortable).toHaveFocus()

    await act(async () => rerender(<View dir="ltr" />))
    expect(screen.getByRole("radio", { name: "Compact" })).toHaveFocus()
    expect(comfortable).toBeChecked()
    expect(change).toHaveBeenCalledExactlyOnceWith("compact", expect.any(Object))
  })

  it("keeps controlled selection with its caller and submits to an associated form", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (value: string) => (
      <>
        <form aria-label="Settings" id="density-form" />
        <Segmented
          aria-label="Density"
          form="density-form"
          name="density"
          options={options}
          value={value}
          onValueChange={change}
        />
      </>
    )
    const { rerender } = render(view("compact"))
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Settings" })
    await user.click(screen.getByRole("radio", { name: "Comfortable reading" }))
    expect(change).toHaveBeenCalledExactlyOnceWith("comfortable", expect.any(Object))
    expect(screen.getByRole("radio", { name: "Compact" })).toBeChecked()
    expect(new FormData(form).get("density")).toBe("compact")
    rerender(view("comfortable"))
    expect(screen.getByRole("radio", { name: "Comfortable reading" })).toBeChecked()
    expect(new FormData(form).get("density")).toBe("comfortable")
  })

  it("preserves Field labels, validation, disabled and read-only state", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const { rerender } = render(
      <form aria-label="Preferences">
        <Field label="Density">
          <Segmented required name="density" options={options} onValueChange={change} />
        </Field>
      </form>,
    )
    const form = screen.getByRole<HTMLFormElement>("form")
    const group = screen.getByRole("radiogroup", { name: "Density" })
    expect(group).toHaveAttribute("aria-required", "true")
    expect(form.checkValidity()).toBe(false)
    await user.click(screen.getByText("Compact"))
    expect(form.checkValidity()).toBe(true)
    expect(change).toHaveBeenCalledOnce()
    rerender(<Segmented aria-label="Density" disabled options={options} onValueChange={change} />)
    expect(screen.getByRole("radio", { name: "Compact" })).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByText("Comfortable reading"))
    expect(change).toHaveBeenCalledOnce()
    rerender(<Segmented aria-label="Density" readOnly options={options} onValueChange={change} />)
    expect(screen.getByRole("radiogroup", { name: "Density" })).toHaveAttribute("aria-readonly", "true")
    await user.click(screen.getByText("Comfortable reading"))
    expect(change).toHaveBeenCalledOnce()
  })
})
