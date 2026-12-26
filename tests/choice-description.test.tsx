import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { Checkbox, RadioGroup, Switch } from "../src/controls/choices"

it("keeps instructions out of the name, preserves caller hints, and activates through the whole label", async () => {
  const user = userEvent.setup()
  const check = vi.fn()
  const form = (hint?: string) => (
    <>
      <span id="policy">Team policy.</span>
      <Switch label="Digest" description={hint} labelPosition="start" aria-describedby="policy" />
      <Checkbox label="Comments" description="Include replies" onCheckedChange={check} />
      <RadioGroup
        aria-label="Sharing"
        options={[
          { value: "all", label: "All" },
          { value: "team", label: "Team", description: "Editors only" },
        ]}
      />
    </>
  )
  const { rerender } = render(form("Sent on Fridays"))
  const toggle = screen.getByRole("switch", { name: "Digest" })
  expect(toggle).toHaveAccessibleDescription("Team policy. Sent on Fridays")
  await user.click(screen.getByText("Sent on Fridays"))
  expect(toggle).toBeChecked()
  toggle.focus()
  rerender(form("Sent on Mondays"))
  expect(toggle).toHaveFocus()
  expect(toggle).toHaveAccessibleDescription("Team policy. Sent on Mondays")
  rerender(form())
  expect(toggle).toBeChecked()
  expect(toggle).toHaveAccessibleDescription("Team policy.")
  await user.click(screen.getByText("Include replies"))
  expect(check).toHaveBeenCalledOnce()
  expect(screen.getByRole("checkbox", { name: "Comments" })).toBeChecked()
  await user.click(screen.getByText("Editors only"))
  const option = screen.getByRole("radio", { name: "Team" })
  expect(option).toBeChecked()
  expect(option).toHaveAccessibleDescription("Editors only")
})

it.each([
  ["switch", Switch],
  ["checkbox", Checkbox],
] as const)(
  "keeps a focused, ARIA-named %s checked as a description appears and disappears",
  async (role, Control) => {
    const user = userEvent.setup()
    const renderChoice = (description?: string) => <Control aria-label="Digest" description={description} />
    const { rerender } = render(renderChoice())
    const control = screen.getByRole(role, { name: "Digest" })
    await user.tab()
    await user.keyboard(" ")
    expect(control).toBeChecked()
    rerender(renderChoice("Every Friday"))
    expect(control).toHaveFocus()
    expect(control).toBeChecked()
    expect(control).toHaveAccessibleDescription("Every Friday")
    rerender(renderChoice())
    expect(control).toHaveFocus()
    expect(control).toBeChecked()
    expect(control).not.toHaveAccessibleDescription()
  },
)
