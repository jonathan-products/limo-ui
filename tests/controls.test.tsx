import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Progress,
  RadioGroup,
  Select,
  Separator,
  Skeleton,
  Slider,
  Spinner,
  Switch,
  Tabs,
  Textarea,
  Toggle,
} from "../src/controls/index.js"

const choices = [
  { value: "local", label: "Local" },
  { value: "private", label: "Private", disabled: true },
  { value: "cloud", label: "Cloud" },
] as const
const panels = choices.map((option) => ({ ...option, content: option.label + " files" }))

describe("actions", () => {
  it("defaults to a non-submit button, composes classes and forwards refs", async () => {
    const user = userEvent.setup()
    const submit = vi.fn((event) => event.preventDefault())
    const click = vi.fn()
    const ref = createRef<HTMLButtonElement>()
    render(
      <form onSubmit={submit}>
        <Button className="custom" onClick={click} ref={ref}>
          Invite
        </Button>
        <Button type="submit" variant="secondary" size="lg">
          Save
        </Button>
      </form>,
    )
    expect(ref.current).toHaveClass("custom", "limo-button")
    await user.click(screen.getByRole("button", { name: "Invite" }))
    expect(click).toHaveBeenCalledOnce()
    expect(submit).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(submit).toHaveBeenCalledOnce()
  })

  it("preserves accessible names and blocks repeat actions during loading", async () => {
    const onClick = vi.fn()
    render(
      <Button iconOnly loading aria-label="Publish" onClick={onClick}>
        +
      </Button>,
    )
    const publish = screen.getByRole("button", { name: "Publish" })
    expect(publish).toBeDisabled()
    expect(publish).toHaveAttribute("aria-busy", "true")
    await userEvent.click(publish)
    expect(onClick).not.toHaveBeenCalled()
  })

  it("supports toggle buttons with controlled and default state", async () => {
    const onPressedChange = vi.fn()
    render(
      <>
        <Toggle pressed={false} onPressedChange={onPressedChange}>
          Pin
        </Toggle>
        <Toggle defaultPressed>Bold</Toggle>
      </>,
    )
    await userEvent.click(screen.getByRole("button", { name: "Pin" }))
    expect(onPressedChange.mock.calls[0]?.[0]).toBe(true)
    expect(screen.getByRole("button", { name: "Pin" })).toHaveAttribute("aria-pressed", "false")
    await userEvent.click(screen.getByRole("button", { name: "Bold" }))
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false")
  })
})

describe("forms", () => {
  it("reports validation errors from the field and clears them after correction", async () => {
    const user = userEvent.setup()
    render(
      <Field
        label="Alias"
        validationMode="onBlur"
        validate={(value) => (String(value).length < 3 ? "Use three or more letters" : null)}
      >
        <Input />
      </Field>,
    )
    const input = screen.getByRole("textbox", { name: "Alias" })
    await user.type(input, "a")
    await user.tab()
    expect(await screen.findByText("Use three or more letters")).toBeVisible()
    await user.type(input, "bc")
    await user.tab()
    await waitFor(() => expect(screen.queryByText("Use three or more letters")).not.toBeInTheDocument())
  })

  it("wires field labels, hints and invalid states to native text controls", async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLTextAreaElement>()
    render(
      <>
        <Field label="Project" description="Name this workspace" error="Choose a longer name">
          <Input name="project" />
        </Field>
        <Field label="Plan">
          <Textarea ref={ref} rows={4} />
        </Field>
        <Input aria-label="Filter" size="sm" disabled />
      </>,
    )
    const project = screen.getByRole("textbox", { name: "Project" })
    expect(project).toHaveAccessibleDescription(/Name this workspace/)
    expect(project).toHaveAccessibleDescription(/Choose a longer name/)
    expect(project).toBeInvalid()
    expect(screen.getByRole("textbox", { name: "Filter" })).toBeDisabled()
    await user.type(screen.getByRole("textbox", { name: "Plan" }), "Write docs")
    expect(ref.current).toHaveValue("Write docs")
  })

  it("submits the checked values with named native inputs and toggles by label", async () => {
    const user = userEvent.setup()
    const handle = vi.fn()
    render(
      <form aria-label="Options">
        <Checkbox label="Notify" name="updates" onCheckedChange={handle} />
        <Switch label="Sync" name="sync" defaultChecked />
        <Checkbox aria-label="All" indeterminate />
        <Switch aria-label="Disabled switch" disabled />
      </form>,
    )
    expect(screen.getByRole("checkbox", { name: "All" })).toBePartiallyChecked()
    await user.click(screen.getByText("Notify"))
    expect(handle.mock.calls[0]?.[0]).toBe(true)
    await user.click(screen.getByText("Sync"))
    expect(screen.getByRole("switch", { name: "Sync" })).not.toBeChecked()
    const data = new FormData(screen.getByRole<HTMLFormElement>("form"))
    expect(data.has("updates")).toBe(true)
    expect(data.has("sync")).toBe(false)
  })

  it("supports radio keyboard navigation while skipping disabled choices", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <RadioGroup aria-label="Storage" options={choices} defaultValue="local" onValueChange={change} />,
    )
    await user.tab()
    await user.keyboard("{ArrowDown}")
    expect(screen.getByRole("radio", { name: "Cloud" })).toBeChecked()
    expect(change.mock.calls[0]?.[0]).toBe("cloud")
  })

  it("selects labels in a popup while preserving the raw form value", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <form aria-label="Settings">
        <Field label="Storage">
          <Select options={choices} placeholder="Choose storage" name="backend" onValueChange={change} />
        </Field>
      </form>,
    )
    const trigger = screen.getByRole("combobox", { name: /Storage/ })
    expect(trigger).toHaveTextContent("Choose storage")
    await user.click(trigger)
    await user.click(await screen.findByRole("option", { name: "Cloud" }))
    expect(change.mock.calls[0]?.[0]).toBe("cloud")
    expect(trigger).toHaveTextContent("Cloud")
    expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("backend")).toBe("cloud")
  })

  it("labels its slider thumb and accepts bounded step changes", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <>
        <Slider label="Scale" min={10} max={50} step={10} defaultValue={40} onValueChange={change} />
        <Slider aria-label="Spacing" value={15} />
      </>,
    )
    const scale = screen.getByRole("slider", { name: "Scale" })
    scale.focus()
    await user.keyboard("{ArrowRight}{ArrowRight}")
    expect(change.mock.calls[0]?.[0]).toBe(50)
    expect(scale).toHaveValue("50")
    expect(screen.getByRole("slider", { name: "Spacing" })).toHaveValue("15")
  })
})

describe("navigation", () => {
  it("fits the accordion headings to the surrounding document outline", () => {
    const { rerender } = render(<Accordion items={panels} />)
    expect(screen.getByRole("heading", { name: "Cloud", level: 2 })).toBeInTheDocument()
    rerender(<Accordion items={panels} headingLevel={4} />)
    expect(screen.getByRole("heading", { name: "Cloud", level: 4 })).toBeInTheDocument()
  })

  it("leaves an unavailable tab set visible and does not activate inaccessible panels", () => {
    render(<Tabs items={[panels[1]]} aria-label="Storage" />)
    expect(screen.getByRole("tab", { name: "Private" })).toHaveAttribute("aria-disabled", "true")
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument()
  })

  it("selects the first enabled tab by default and updates the associated panel", async () => {
    const changed = vi.fn()
    render(<Tabs items={panels.slice(1)} aria-label="Storage" onValueChange={changed} />)
    expect(screen.getByRole("tab", { name: "Cloud" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Cloud files")
  })

  it("keeps disabled tabs discoverable by keyboard without activating their panels", async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    render(
      <>
        <Tabs items={panels} defaultValue="local" aria-label="Storage" onValueChange={changed} />
        <Tabs items={[]} aria-label="Empty" />
      </>,
    )
    await user.tab()
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("tab", { name: "Private" })).toHaveFocus()
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Local files")
    expect(changed).not.toHaveBeenCalled()
    await user.keyboard("{ArrowRight}")
    await waitFor(() => expect(screen.getByRole("tabpanel")).toHaveTextContent("Cloud files"))
    expect(changed.mock.calls[0]?.[0]).toBe("cloud")
  })

  it("supports multiple accordion panels without mutating the caller’s selection", async () => {
    const change = vi.fn()
    const selected = Object.freeze(["local"])
    render(<Accordion items={panels} multiple defaultValue={selected} onValueChange={change} />)
    await userEvent.click(screen.getByRole("button", { name: "Cloud" }))
    expect(screen.getByText("Local files")).toBeVisible()
    expect(screen.getByText("Cloud files")).toBeVisible()
    expect(change.mock.calls[0]?.[0]).toEqual(["local", "cloud"])
    expect(selected).toEqual(["local"])
  })
})

describe("feedback", () => {
  it("supports indeterminate and determinate progress and custom ranges", () => {
    render(
      <>
        <Progress value={45} max={90} label="Files" />
        <Progress value={null} aria-label="Sync" />
      </>,
    )
    const files = screen.getByRole("progressbar", { name: "Files" })
    expect(files).toHaveAttribute("aria-valuenow", "45")
    expect(files).toHaveAttribute("aria-valuemax", "90")
    expect(screen.getByRole("progressbar", { name: "Sync" })).not.toHaveAttribute("aria-valuenow")
  })

  it("renders accessible content, user-defined classes and decorative placeholders", () => {
    render(
      <Card className="custom">
        <Avatar fallback="LS" alt="Lin Silva" />
        <Avatar fallback="CB" src="/avatar.jpg" size="lg" />
        <Badge tone="success">Complete</Badge>
        <Badge>Draft</Badge>
        <Separator />
        <Separator orientation="vertical" />
        <Alert title="Saved">All changes are live.</Alert>
        <Alert tone="danger">Upload failed</Alert>
        <Spinner aria-label="Loading files" size={24} />
        <Skeleton data-testid="loading" />
      </Card>,
    )
    expect(screen.getByText("LS")).toBeInTheDocument()
    expect(screen.getByText("Complete").closest(".custom")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Upload failed")
    expect(screen.getByRole("status", { name: "Loading files" })).toBeInTheDocument()
    expect(screen.getByTestId("loading")).toHaveAttribute("aria-hidden", "true")
  })
})

describe("integration with controlled React forms", () => {
  it("leaves controlled selections unchanged until the caller supplies an update", async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLButtonElement>()
    const onValueChange = vi.fn()
    const { rerender } = render(
      <>
        <Select
          options={choices}
          value="local"
          aria-label="Drive"
          onValueChange={onValueChange}
          ref={ref}
        />
        <Accordion items={panels} value={["local"]} />
      </>,
    )
    await user.click(screen.getByRole("combobox", { name: "Drive" }))
    await user.click(await screen.findByRole("option", { name: "Cloud" }))
    expect(onValueChange).toHaveBeenCalledWith("cloud")
    expect(ref.current).toHaveTextContent("Local")
    await user.click(screen.getByRole("button", { name: "Cloud" }))
    expect(screen.getByRole("button", { name: "Local" })).toHaveAttribute("aria-expanded", "true")
    rerender(<Select options={choices} value="cloud" aria-label="Drive" ref={ref} />)
    expect(ref.current).toHaveTextContent("Cloud")
  })

  it("preserves typed values and emits updates on both kinds of text fields", async () => {
    const user = userEvent.setup()
    const title = vi.fn()
    const notes = vi.fn()
    render(
      <form aria-label="Project">
        <Input name="title" aria-label="Title" defaultValue="Run" onValueChange={title} />
        <Textarea name="notes" aria-label="Notes" defaultValue="Details" onValueChange={notes} />
      </form>,
    )
    await user.type(screen.getByRole("textbox", { name: "Title" }), "s")
    await user.type(screen.getByRole("textbox", { name: "Notes" }), ".")
    expect(title.mock.calls[0]?.[0]).toBe("Runs")
    expect(notes.mock.calls[0]?.[0]).toBe("Details.")
    const form = new FormData(screen.getByRole<HTMLFormElement>("form"))
    expect(Object.fromEntries(form.entries())).toEqual({ title: "Runs", notes: "Details." })
  })
})
