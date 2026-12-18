import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { Dialog, Mentions, type MentionOption, type MentionsProps } from "@limo-ui/react"

const options = [
  { value: "alina", label: "Alina Hill", disabled: true },
  { value: "alice", label: "Alice Chen" },
  { value: "bob", label: "Bob Stone" },
] satisfies readonly MentionOption[]

const textbox = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" })
const suggestions = () => screen.queryByRole("listbox", { name: "Mention suggestions" })

function moveCaret(input: HTMLTextAreaElement, start: number, end = start) {
  act(() => {
    input.focus()
    input.setSelectionRange(start, end)
  })
  fireEvent.select(input)
}

describe("Mentions", () => {
  it("replaces just the caret token and moves past existing space while submitting the full text", async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    const selected = vi.fn()
    const nativeSelect = vi.fn()
    render(
      <form data-testid="message-form">
        <Mentions
          aria-label="Message"
          name="body"
          options={options}
          defaultValue="Before @alix and after"
          onValueChange={changed}
          onMentionSelect={selected}
          onSelect={nativeSelect}
        />
      </form>,
    )
    const input = textbox()
    moveCaret(input, "Before @ali".length)
    const list = suggestions()!
    expect(list).toBeVisible()
    expect(input).toHaveAttribute("aria-controls", list.id)
    expect(input.tagName).toBe("TEXTAREA")
    expect(within(list).getByRole("option", { name: "Alina Hill @alina" })).toHaveAttribute(
      "aria-disabled",
      "true",
    )
    expect(within(list).queryByRole("option", { name: "Bob Stone @bob" })).toBeNull()
    await user.keyboard("{ArrowDown}")
    const active = within(list).getByRole("option", { name: "Alice Chen @alice" })
    expect(input).toHaveAttribute("aria-activedescendant", active.id)
    await user.keyboard("{Enter}")
    expect(input).toHaveValue("Before @alice and after")
    expect(input.selectionStart).toBe("Before @alice ".length)
    expect(new FormData(screen.getByTestId<HTMLFormElement>("message-form")).get("body")).toBe(input.value)
    expect(changed).toHaveBeenCalledExactlyOnceWith(input.value)
    expect(selected).toHaveBeenCalledExactlyOnceWith(options[1])
    expect(nativeSelect).toHaveBeenCalled()
    expect(suggestions()).toBeNull()
  })

  it("leaves email addresses and noncollapsed selections alone and keeps Escape dismissed until input changes", async () => {
    const user = userEvent.setup()
    render(<Mentions aria-label="Message" options={options} defaultValue="me@alex.com @al" />)
    const input = textbox()
    moveCaret(input, "me@al".length)
    expect(suggestions()).toBeNull()
    moveCaret(input, 12, input.value.length)
    expect(suggestions()).toBeNull()
    moveCaret(input, input.value.length)
    expect(suggestions()).toBeVisible()
    await user.keyboard("{Escape}")
    fireEvent.select(input)
    expect(suggestions()).toBeNull()
    await user.keyboard("i")
    expect(suggestions()).toBeVisible()
    await user.keyboard("{Backspace}")
    expect(input).toHaveValue("me@alex.com @al")
    expect(input).toHaveFocus()
    expect(suggestions()).toBeVisible()
    await user.tab()
    expect(suggestions()).toBeNull()
  })

  it.each(["prevented", "rejected"] as const)(
    "keeps suggestions dismissed when a text edit is %s",
    async (behavior) => {
      const user = userEvent.setup()
      const changed = vi.fn()
      render(
        <Mentions
          aria-label="Message"
          options={options}
          defaultValue="@al"
          value={behavior === "rejected" ? "@al" : undefined}
          onChange={(event) => {
            if (behavior === "prevented") event.preventDefault()
          }}
          onValueChange={changed}
        />,
      )
      const input = textbox()
      moveCaret(input, 3)
      expect(suggestions()).toBeVisible()
      await user.keyboard("{Escape}i")
      moveCaret(input, 3)
      expect(input).toHaveValue("@al")
      expect(changed).toHaveBeenCalledTimes(behavior === "rejected" ? 1 : 0)
      expect(suggestions()).toBeNull()
    },
  )

  it("dismisses suggestions before allowing Escape to close a containing Dialog", async () => {
    const user = userEvent.setup()
    const onDialogOpenChange = vi.fn()
    render(
      <Dialog title="Compose message" trigger={<button>Compose</button>} onOpenChange={onDialogOpenChange}>
        <Mentions aria-label="Message" options={options} defaultValue="@al" />
      </Dialog>,
    )
    const trigger = screen.getByRole("button", { name: "Compose" })
    await user.click(trigger)
    const dialog = screen.getByRole("dialog", { name: "Compose message" })
    const input = textbox()
    moveCaret(input, 3)
    expect(suggestions()).toBeVisible()

    await user.keyboard("{Escape}")
    expect(dialog).toBeVisible()
    expect(onDialogOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(input).toHaveFocus()
    expect(suggestions()).toBeNull()
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog", { name: "Compose message" })).toBeNull()
    expect(onDialogOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it("lets the caller prevent the suggestions Escape behavior", async () => {
    const user = userEvent.setup()
    const keyDown = vi.fn<NonNullable<MentionsProps["onKeyDown"]>>((event) => {
      if (event.key === "Escape") event.preventDefault()
    })
    render(<Mentions aria-label="Message" options={options} defaultValue="@al" onKeyDown={keyDown} />)
    moveCaret(textbox(), 3)
    await user.keyboard("{Escape}")
    expect(keyDown).toHaveBeenCalledTimes(1)
    expect(suggestions()).toBeVisible()
  })

  it("requests a controlled update once and leaves the native text and caret intact when the owner rejects it", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    const changed = vi.fn()
    render(
      <Mentions
        aria-label="Message"
        options={options}
        value="@al and later"
        onValueChange={changed}
        onMentionSelect={selected}
      />,
    )
    const input = textbox()
    moveCaret(input, 3)
    await user.keyboard("{ArrowUp}{Enter}")
    expect(changed).toHaveBeenCalledExactlyOnceWith("@alice and later")
    expect(selected).toHaveBeenCalledExactlyOnceWith(options[1])
    expect(input).toHaveValue("@al and later")
    expect(input.selectionStart).toBe(3)
    expect(suggestions()).toBeNull()
  })

  it("retains textarea focus on a pointer selection and restores the caret when an owner accepts the value", async () => {
    const user = userEvent.setup()
    function Example() {
      const [value, setValue] = useState("(@bo), later")
      return <Mentions aria-label="Message" options={options} value={value} onValueChange={setValue} />
    }
    render(<Example />)
    const input = textbox()
    moveCaret(input, "(@bo".length)
    await user.click(screen.getByRole("option", { name: "Bob Stone @bob" }))
    expect(input).toHaveFocus()
    expect(input).toHaveValue("(@bob), later")
    expect(input.selectionEnd).toBe("(@bob".length)
    expect(suggestions()).toBeNull()
  })

  it("does not intercept composition or native Enter until an option is deliberately selected", async () => {
    const user = userEvent.setup()
    const selected = vi.fn()
    const start = vi.fn()
    const end = vi.fn()
    render(
      <Mentions
        aria-label="Message"
        options={options}
        defaultValue="@al"
        onMentionSelect={selected}
        onCompositionStart={start}
        onCompositionEnd={end}
      />,
    )
    const input = textbox()
    moveCaret(input, 3)
    await user.keyboard("{ArrowDown}")
    fireEvent.compositionStart(input)
    expect(suggestions()).toBeNull()
    expect(fireEvent.keyDown(input, { key: "Enter", isComposing: true })).toBe(true)
    expect(selected).not.toHaveBeenCalled()
    fireEvent.compositionEnd(input)
    expect(start).toHaveBeenCalledTimes(1)
    expect(end).toHaveBeenCalledTimes(1)
    await user.keyboard("{Enter}")
    expect(input).toHaveValue("@al\n")
  })

  it("names options with both the displayed label and handle to distinguish people with the same name", () => {
    render(
      <Mentions
        aria-label="Message"
        defaultValue="@"
        options={[
          { label: "Alex", value: "alex-sales" },
          { label: "Alex", value: "alex-design" },
        ]}
      />,
    )
    moveCaret(textbox(), 1)
    expect(screen.getByRole("option", { name: "Alex @alex-sales" })).toBeVisible()
    expect(screen.getByRole("option", { name: "Alex @alex-design" })).toBeVisible()
  })

  it("honors read-only fields, native form reset and maximum length", async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <form>
        <Mentions aria-label="Message" options={options} defaultValue="@al" readOnly />
        <button type="reset">Reset</button>
      </form>,
    )
    moveCaret(textbox(), 3)
    expect(suggestions()).toBeNull()
    rerender(
      <form>
        <Mentions aria-label="Message" options={options} defaultValue="@al" maxLength={5} />
        <button type="reset">Reset</button>
      </form>,
    )
    const input = textbox()
    moveCaret(input, 3)
    expect(suggestions()).toBeNull()
    await user.keyboard("a")
    expect(input).toHaveValue("@ala")
    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(input).toHaveValue("@al")
  })
})
