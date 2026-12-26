import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { Button } from "../src/controls/actions"

it("can retain focus during a request without permitting activation or a second submit", async () => {
  const user = userEvent.setup()
  const click = vi.fn()
  const submit = vi.fn((event) => event.preventDefault())
  const view = (loading: boolean, disabled = false) => (
    <form onSubmit={submit}>
      <Button type="submit" loading={loading} focusableWhileLoading disabled={disabled} onClick={click}>
        Save list
      </Button>
      <button type="button">Cancel</button>
    </form>
  )
  const { rerender } = render(view(false))
  const button = screen.getByRole("button", { name: "Save list" })
  await user.tab()
  await user.keyboard("{Enter}")
  rerender(view(true))
  expect(button).toHaveFocus()
  expect(button).toHaveAttribute("aria-disabled", "true")
  expect(button).toHaveAttribute("aria-busy", "true")
  await user.keyboard("{Enter} ")
  await user.click(button)
  expect(click).toHaveBeenCalledOnce()
  expect(submit).toHaveBeenCalledOnce()
  await user.tab()
  rerender(view(false))
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus()
  await user.tab({ shift: true })
  await user.keyboard("{Enter}")
  expect(submit).toHaveBeenCalledTimes(2)
  rerender(view(true, true))
  expect(button).toBeDisabled()
})
