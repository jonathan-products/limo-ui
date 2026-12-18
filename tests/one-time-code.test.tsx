import { createRef, useState } from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { OneTimeCode } from "@limo-ui/react"

describe("OneTimeCode", () => {
  it("collects a single named form value and reports only real edits", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const complete = vi.fn()
    const ref = createRef<HTMLInputElement>()
    render(
      <form aria-label="Verification">
        <label htmlFor="code">Security code</label>
        <OneTimeCode
          ref={ref}
          id="code"
          name="code"
          length={4}
          required
          onValueChange={change}
          onComplete={complete}
        />
      </form>,
    )
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Security code" })
    expect(screen.getAllByRole("textbox")).toEqual([input])
    expect(ref.current).toBe(input)
    expect(input).toHaveAttribute("autocomplete", "one-time-code")
    expect(input).toHaveAttribute("inputmode", "numeric")
    await user.type(input, "0z12")
    expect(input).toHaveValue("012")
    expect(input).toBeInvalid()
    expect(change.mock.calls).toEqual([["0"], ["01"], ["012"]])
    await user.type(input, "3!")
    expect(input).toBeValid()
    expect(complete.mock.calls).toEqual([["0123"]])
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("code")).toBe("0123")
  })

  it("normalizes formatted paste before applying the length and replaces a selection", async () => {
    const user = userEvent.setup()
    const complete = vi.fn()
    render(<OneTimeCode aria-label="Verification code" defaultValue="12" onComplete={complete} />)
    const input = screen.getByRole<HTMLInputElement>("textbox")
    await user.click(input)
    input.setSelectionRange(1, 2)
    await user.paste("34 56-789")
    expect(input).toHaveValue("134567")
    expect(complete).toHaveBeenCalledExactlyOnceWith("134567")
    expect(input.selectionEnd).toBe(6)
    input.setSelectionRange(2, 4)
    await user.paste("99")
    expect(input).toHaveValue("139967")
    expect(input.selectionEnd).toBe(4)
    await user.keyboard("{ArrowLeft}{Backspace}")
    expect(input).toHaveValue("13967")
    expect(input.selectionStart).toBe(2)
  })

  it("uses an externally controlled code and normalizes its incoming value", async () => {
    const user = userEvent.setup()
    const complete = vi.fn()
    function Controlled() {
      const [value, setValue] = useState("x00")
      return (
        <>
          <OneTimeCode
            aria-label="Verification code"
            length={4}
            value={value}
            onValueChange={setValue}
            onComplete={complete}
          />
          <button onClick={() => setValue("a4390-x1")}>Replace</button>
        </>
      )
    }
    render(<Controlled />)
    const input = screen.getByRole("textbox")
    expect(input).toHaveValue("00")
    await user.type(input, "10")
    expect(input).toHaveValue("0010")
    await user.click(screen.getByRole("button", { name: "Replace" }))
    expect(input).toHaveValue("4390")
    expect(complete).toHaveBeenCalledExactlyOnceWith("0010")
  })

  it("preserves native states and external error text", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <>
        <OneTimeCode
          aria-label="Verification code"
          aria-describedby="hint"
          invalid
          disabled
          onValueChange={change}
        />
        <p id="hint">Request another code.</p>
      </>,
    )
    const input = screen.getByRole("textbox")
    expect(input).toHaveAccessibleDescription("Request another code.")
    expect(input).toBeInvalid()
    expect(input).toBeDisabled()
    await user.type(input, "1234")
    expect(change).not.toHaveBeenCalled()
  })

  it("sanitizes native input changes without moving the caret beyond the edited segment", () => {
    render(<OneTimeCode aria-label="Verification code" defaultValue="123" />)
    const input = screen.getByRole<HTMLInputElement>("textbox")
    fireEvent.change(input, { target: { value: "1a023", selectionStart: 3, selectionEnd: 3 } })
    expect(input).toHaveValue("1023")
    expect(input.selectionStart).toBe(2)
    expect(input.selectionEnd).toBe(2)
  })

  it("resets to the default value when the associated form resets", async () => {
    const user = userEvent.setup()
    render(
      <>
        <form id="verification" aria-label="Verification" />
        <OneTimeCode form="verification" aria-label="Verification code" defaultValue="42" />
      </>,
    )
    const input = screen.getByRole("textbox")
    await user.type(input, "88")
    expect(input).toHaveValue("4288")
    await act(async () => screen.getByRole<HTMLFormElement>("form").reset())
    expect(input).toHaveValue("42")
  })

  it("preserves an edit when the host cancels a form reset", async () => {
    const user = userEvent.setup()
    render(
      <form aria-label="Verification" onReset={(event) => event.preventDefault()}>
        <OneTimeCode aria-label="Verification code" defaultValue="42" />
      </form>,
    )
    const input = screen.getByRole("textbox")
    await user.type(input, "88")
    await act(async () => screen.getByRole<HTMLFormElement>("form").reset())
    expect(input).toHaveValue("4288")
  })

  it("discards trimmed uncontrolled digits without reporting completion on rerender", async () => {
    const user = userEvent.setup()
    const complete = vi.fn()
    const code = (length: number) => (
      <OneTimeCode aria-label="Verification code" length={length} onComplete={complete} />
    )
    const { rerender } = render(code(6))
    const input = screen.getByRole("textbox")
    await user.type(input, "123456")
    expect(complete).toHaveBeenCalledExactlyOnceWith("123456")
    rerender(code(4))
    expect(input).toHaveValue("1234")
    rerender(code(6))
    expect(input).toHaveValue("1234")
    expect(complete).toHaveBeenCalledOnce()
  })
})
