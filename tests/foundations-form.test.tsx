import { useState } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Field, Input } from "../src/controls/fields.js"
import {
  CheckboxGroup,
  ErrorSummary,
  Fieldset,
  Form,
  InputGroup,
  RepeatingFields,
} from "../src/foundations/form.js"

describe("Form structure", () => {
  it("validates before calling the typed submit handler and forwards the field value", async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <Form<{ email: string }> aria-label="Invitation" onFormSubmit={submit}>
        <Field label="Email" name="email">
          <Input type="email" required />
        </Field>
        <button type="submit">Invite</button>
      </Form>,
    )
    await user.click(screen.getByRole("button", { name: "Invite" }))
    expect(submit).not.toHaveBeenCalled()
    expect(screen.getByRole("textbox", { name: "Email" })).toBeInvalid()
    await user.type(screen.getByRole("textbox", { name: "Email" }), "opal@example.com")
    await user.click(screen.getByRole("button", { name: "Invite" }))
    expect(submit.mock.calls[0]?.[0]).toEqual({ email: "opal@example.com" })
  })

  it("uses the legend to label a fieldset and native disabled context", () => {
    render(
      <Fieldset legend="Members-only settings" disabled>
        <Input aria-label="Visibility" />
      </Fieldset>,
    )
    expect(screen.getByRole("group", { name: "Members-only settings" })).toBeVisible()
    expect(screen.getByRole("textbox", { name: "Visibility" })).toBeDisabled()
  })

  it("keeps input-group actions independently operable and preserves field labeling", async () => {
    const action = vi.fn()
    render(
      <Field label="Package name">
        <InputGroup leading="@" trailing={<button onClick={action}>Check</button>}>
          <Input />
        </InputGroup>
      </Field>,
    )
    await userEvent.type(screen.getByRole("textbox", { name: "Package name" }), "studio")
    await userEvent.click(screen.getByRole("button", { name: "Check" }))
    expect(action).toHaveBeenCalledOnce()
    expect(screen.getByRole("textbox", { name: "Package name" })).toHaveValue("studio")
  })

  it("submits selected checkbox values under one name and respects disabled options", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const options = [
      { value: "email", label: "Email" },
      { value: "sms", label: "Text message" },
      { value: "push", label: "Push", disabled: true },
    ]
    render(
      <form aria-label="Preferences">
        <CheckboxGroup
          legend="Delivery"
          name="channel"
          options={options}
          defaultValue={["email"]}
          onValueChange={change}
        />
      </form>,
    )
    expect(screen.getByRole("group", { name: "Delivery" })).toBeVisible()
    expect(screen.getByRole("checkbox", { name: "Email" })).toBeChecked()
    await user.click(screen.getByRole("checkbox", { name: "Text message" }))
    await user.click(screen.getByRole("checkbox", { name: "Push" }))
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("channel")).toEqual([
      "email",
      "sms",
    ])
    expect(change).toHaveBeenCalledExactlyOnceWith(["email", "sms"])
  })

  it("obeys the controlled checkbox selection and supports disabling the entire group", async () => {
    const change = vi.fn()
    const options = [{ value: "email", label: "Email" }]
    const { rerender } = render(
      <CheckboxGroup legend="Delivery" options={options} value={[]} onValueChange={change} />,
    )
    await userEvent.click(screen.getByRole("checkbox", { name: "Email" }))
    expect(screen.getByRole("checkbox", { name: "Email" })).not.toBeChecked()
    expect(change).toHaveBeenCalledExactlyOnceWith(["email"])
    rerender(
      <CheckboxGroup
        legend="Delivery"
        options={options}
        value={["email"]}
        onValueChange={change}
        disabled
      />,
    )
    expect(screen.getByRole("checkbox", { name: "Email" })).toBeChecked()
    expect(screen.getByRole("checkbox", { name: "Email" })).toHaveAttribute("data-disabled")
  })

  it("adds and removes stable rows, respects limits and returns focus to a remaining action", async () => {
    const user = userEvent.setup()
    function Fixture() {
      const [items, setItems] = useState([{ id: "original", label: "Primary" }])
      return (
        <RepeatingFields
          legend="Contact methods"
          items={items}
          createItem={() => ({ id: "new", label: "Secondary" })}
          onItemsChange={setItems}
          renderItem={(item) => <Input aria-label={item.label} />}
          minItems={1}
          maxItems={2}
        />
      )
    }
    render(<Fixture />)
    await user.type(screen.getByRole("textbox", { name: "Primary" }), "retained")
    expect(screen.getByRole("button", { name: "Remove item 1" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Add item" }))
    expect(screen.getByRole("textbox", { name: "Secondary" })).toHaveFocus()
    expect(screen.getByRole("button", { name: "Add item" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Remove item 2" }))
    expect(screen.queryByRole("textbox", { name: "Secondary" })).not.toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Primary" })).toHaveValue("retained")
    expect(screen.getByRole("button", { name: "Add item" })).toHaveFocus()
  })

  it("focuses the summary when errors appear, then takes the user to the relevant field", async () => {
    const errors = [{ fieldId: "delivery:email", message: "Enter a delivery email" }]
    const view = (present: boolean) => (
      <>
        <ErrorSummary issues={present ? errors : []} focusOnShow />
        <Input id="delivery:email" aria-label="Delivery email" />
      </>
    )
    const { rerender } = render(view(false))
    expect(screen.queryByRole("region")).not.toBeInTheDocument()
    rerender(view(true))
    expect(screen.getByRole("region", { name: "Check the following fields" })).toHaveFocus()
    const link = screen.getByRole("link", { name: "Enter a delivery email" })
    expect(link).toHaveAttribute("href", "#delivery%3Aemail")
    await userEvent.click(link)
    expect(screen.getByRole("textbox", { name: "Delivery email" })).toHaveFocus()
    rerender(view(true))
    expect(screen.getByRole("textbox", { name: "Delivery email" })).toHaveFocus()
  })
})
