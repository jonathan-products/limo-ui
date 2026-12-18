import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { ColorField, Form } from "@limo-ui/react"

const colorInput = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Accent color" })
const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Appearance" })
const submittedColor = () => new FormData(form()).get("accent")

function resetForm() {
  return act(async () => {
    form().reset()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe("ColorField", () => {
  it("preserves shorthand while editing and serializes only the canonical value", async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    const submit = vi.fn()
    render(
      <form
        aria-label="Appearance"
        onSubmit={(event) => {
          event.preventDefault()
          submit(submittedColor())
        }}
      >
        <ColorField label="Accent color" name="accent" defaultValue="#136" onValueChange={changed} />
        <button>Save appearance</button>
      </form>,
    )
    const input = colorInput()
    expect(input).toHaveValue("#113366")
    await user.click(input)
    input.select()
    await user.paste("  #AbC ")
    expect(input).toHaveValue("  #AbC ")
    expect(input.selectionStart).toBe(7)
    expect(changed).toHaveBeenCalledExactlyOnceWith("#aabbcc")
    expect(screen.getByRole("img", { name: "Color preview #aabbcc" })).toBeInTheDocument()
    expect(submittedColor()).toBe("#aabbcc")

    await user.keyboard("{Enter}")
    expect(submit).toHaveBeenCalledExactlyOnceWith("#aabbcc")
    expect(input).toHaveValue("#aabbcc")
    expect(input).toHaveFocus()
  })

  it("keeps the accepted swatch while invalid text blocks submission", async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    const submitted = vi.fn()
    render(
      <form
        aria-label="Appearance"
        onSubmit={(event) => {
          event.preventDefault()
          submitted()
        }}
      >
        <ColorField label="Accent color" name="accent" defaultValue="#2368a0" onValueChange={changed} />
        <button>Save appearance</button>
      </form>,
    )
    const input = colorInput()
    fireEvent.change(input, { target: { value: "#12" } })
    expect(input).not.toHaveAttribute("aria-invalid", "true")
    expect(screen.getByRole("img", { name: "Color preview #2368a0" })).toBeInTheDocument()
    expect(submittedColor()).toBeNull()
    expect(input.validity.valid).toBe(false)
    await user.click(screen.getByRole("button", { name: "Save appearance" }))
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAccessibleDescription("Enter a hex color such as #369 or #336699.")
    expect(input).toHaveValue("#12")
    expect(submitted).not.toHaveBeenCalled()
    expect(changed).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: "#12345678" } })
    expect(input.validity.valid).toBe(false)
    expect(submittedColor()).toBeNull()
    fireEvent.change(input, { target: { value: "#3366FF" } })
    expect(input).not.toHaveAttribute("aria-invalid", "true")
    expect(submittedColor()).toBe("#3366ff")
  })

  it("keeps the caret on controlled acceptance and honors an external replacement", async () => {
    const changed = vi.fn()
    function Editor() {
      const [value, update] = useState<string | null>("#123456")
      return (
        <>
          <ColorField
            label="Accent color"
            value={value}
            onValueChange={(next) => {
              changed(next)
              update(next)
            }}
          />
          <button onClick={() => update("#d12")}>Use a preset</button>
        </>
      )
    }
    const user = userEvent.setup()
    render(<Editor />)
    const input = colorInput()
    await user.click(input)
    input.setSelectionRange(2, 3)
    await user.keyboard("F")
    expect(input).toHaveValue("#1F3456")
    expect(input.selectionStart).toBe(3)
    expect(changed).toHaveBeenCalledExactlyOnceWith("#1f3456")
    expect(screen.getByRole("img", { name: "Color preview #1f3456" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Use a preset" }))
    expect(input).toHaveValue("#dd1122")
  })

  it("drops an accepted shorthand draft when the owner restores the previous value", async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    const view = (value: string) => (
      <form aria-label="Appearance">
        <ColorField label="Accent color" name="accent" value={value} onValueChange={changed} />
      </form>
    )
    const { rerender } = render(view("#112233"))
    const input = colorInput()
    await user.click(input)
    input.select()
    await user.paste("#456")
    expect(changed).toHaveBeenCalledExactlyOnceWith("#445566")
    rerender(view("#445566"))
    expect(input).toHaveValue("#456")
    expect(input.selectionStart).toBe(4)
    expect(submittedColor()).toBe("#445566")

    rerender(view("#112233"))
    expect(input).toHaveFocus()
    expect(input).toHaveValue("#112233")
    expect(input).toBeValid()
    expect(submittedColor()).toBe("#112233")
    expect(screen.getByRole("img", { name: "Color preview #112233" })).toBeInTheDocument()
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it.each([
    {
      message: "invalid",
      text: "#12",
      fallback: "Enter a hex color such as #369 or #336699.",
    },
    {
      message: "required",
      text: "",
      fallback: "Enter a color.",
    },
    {
      message: "unaccepted",
      text: "#456",
      fallback: "This color has not been accepted.",
    },
  ] as const)(
    "blocks $message in native and Limo Form validation when its message is blank",
    async ({ message, text, fallback }) => {
      const user = userEvent.setup()
      const submit = vi.fn()
      render(
        <Form aria-label="Appearance" onFormSubmit={submit}>
          <ColorField
            label="Accent color"
            name="accent"
            value="#112233"
            required={message === "required"}
            messages={{ [message]: "" }}
          />
          <button>Save appearance</button>
        </Form>,
      )
      const input = colorInput()
      fireEvent.change(input, { target: { value: text } })
      expect(input.validity.valid).toBe(false)
      expect(submittedColor()).toBeNull()
      await user.click(screen.getByRole("button", { name: "Save appearance" }))
      expect(input).toHaveAccessibleDescription(fallback)
      expect(submit).not.toHaveBeenCalled()
    },
  )

  it("omits a rejected controlled edit and restores the controlled value on uncancelled reset", async () => {
    const changed = vi.fn()
    render(
      <form aria-label="Appearance">
        <ColorField label="Accent color" name="accent" value="#369" onValueChange={changed} required />
      </form>,
    )
    const input = colorInput()
    fireEvent.change(input, { target: { value: "#112233" } })
    expect(changed).toHaveBeenCalledExactlyOnceWith("#112233")
    expect(screen.getByRole("img", { name: "Color preview #336699" })).toBeInTheDocument()
    expect(submittedColor()).toBeNull()
    expect(input.validity.valid).toBe(false)
    const cancel = (event: Event) => event.preventDefault()
    form().addEventListener("reset", cancel, { once: true })
    await resetForm()
    expect(input).toHaveValue("#112233")
    await resetForm()
    expect(input).toHaveValue("#336699")
    expect(submittedColor()).toBe("#336699")
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it("resets an externally associated field and omits empty or disabled values", async () => {
    const props = { label: "Accent color", name: "accent", form: "appearance", defaultValue: "#369" }
    const view = (disabled = false) => (
      <>
        <form id="appearance" aria-label="Appearance" />
        <ColorField {...props} disabled={disabled} />
      </>
    )
    const { rerender } = render(view())
    const input = colorInput()
    fireEvent.change(input, { target: { value: "" } })
    expect(input).toBeValid()
    expect(screen.getByRole("img", { name: "No color selected" })).toBeInTheDocument()
    expect(submittedColor()).toBeNull()
    await resetForm()
    expect(input).toHaveValue("#336699")
    expect(submittedColor()).toBe("#336699")
    rerender(view(true))
    expect(input).toBeDisabled()
    expect(submittedColor()).toBeNull()
  })

  it("uses the current default when an ancestor updates it during a native reset", async () => {
    function Editor() {
      const [initial, setInitial] = useState("#369")
      return (
        <form aria-label="Appearance" onReset={() => setInitial("#703")}>
          <ColorField label="Accent color" name="accent" defaultValue={initial} />
          <button type="reset">Reset</button>
        </form>
      )
    }

    const user = userEvent.setup()
    render(<Editor />)
    const input = colorInput()
    fireEvent.change(input, { target: { value: "#a0f" } })
    expect(submittedColor()).toBe("#aa00ff")
    await user.click(screen.getByRole("button", { name: "Reset" }))
    await waitFor(() => expect(input).toHaveValue("#770033"))
    expect(submittedColor()).toBe("#770033")
  })

  it("blocks required empty input and supplies canonical values to Limo Form", async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <Form aria-label="Appearance" onFormSubmit={submit}>
        <ColorField label="Accent color" name="accent" required />
        <button>Save appearance</button>
      </Form>,
    )
    const input = colorInput()
    expect(input).toBeRequired()
    await user.click(screen.getByRole("button", { name: "Save appearance" }))
    await waitFor(() => expect(input).toHaveAccessibleDescription("Enter a color."))
    expect(submit).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: "#a0F" } })
    await user.click(screen.getByRole("button", { name: "Save appearance" }))
    expect(submit).toHaveBeenCalledOnce()
    expect(submit.mock.calls[0][0]).toEqual({ accent: "#aa00ff" })
  })

  it("clears validation feedback when resetting to an initially empty field", async () => {
    const user = userEvent.setup()
    render(
      <form aria-label="Appearance">
        <ColorField label="Accent color" name="accent" required />
        <button>Save appearance</button>
      </form>,
    )
    const input = colorInput()
    await user.click(input)
    await user.keyboard("#xx{Enter}")
    expect(input).toHaveAttribute("aria-invalid", "true")
    await resetForm()
    expect(input).toHaveValue("")
    expect(input).not.toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveFocus()
    expect(input.validity.valueMissing).toBe(true)
    await user.keyboard("{Enter}")
    expect(input).toHaveAttribute("aria-invalid", "true")
  })
})
