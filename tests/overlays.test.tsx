import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, useState } from "react"
import { LimoLocaleProvider } from "../src/locale"
import { describe, expect, it, vi } from "vitest"
import {
  CommandPalette,
  Dialog,
  Drawer,
  DropdownMenu,
  Popover,
  ToastProvider,
  Tooltip,
  useToast,
} from "../src/overlays/index.js"

describe("Surface overlays", () => {
  it.each([Dialog, Drawer, Popover])("supports custom initial and return focus", async (Surface) => {
    const user = userEvent.setup()
    const edit = createRef<HTMLInputElement>()
    const destination = createRef<HTMLButtonElement>()
    render(
      <>
        <button ref={destination}>Return to list</button>
        <Surface title="Edit" trigger={<button>Edit</button>} initialFocus={edit} finalFocus={destination}>
          <button>Undo</button>
          <input ref={edit} aria-label="New title" />
        </Surface>
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await waitFor(() => expect(edit.current).toHaveFocus())
    await user.keyboard("{Escape}")
    await waitFor(() => expect(destination.current).toHaveFocus())
  })

  it.each([Dialog, Drawer])(
    "keeps a titled and described dialog and restores trigger focus",
    async (Surface) => {
      const user = userEvent.setup()
      const change = vi.fn()
      render(
        <Surface
          trigger={<button>Settings</button>}
          title="Preferences"
          description="Only you can see this"
          footer={<button>Save</button>}
          onOpenChange={change}
        >
          <input aria-label="Display name" />
        </Surface>,
      )
      const trigger = screen.getByRole("button", { name: "Settings" })
      await user.click(trigger)
      const dialog = await screen.findByRole("dialog", { name: "Preferences" })
      expect(dialog).toHaveAccessibleDescription("Only you can see this")
      expect(within(dialog).getByRole("button", { name: "Save" })).toBeVisible()
      expect(change).toHaveBeenLastCalledWith(true)
      await user.keyboard("{Escape}")
      await waitFor(() => expect(dialog).not.toBeInTheDocument())
      expect(change).toHaveBeenLastCalledWith(false)
      await waitFor(() => expect(trigger).toHaveFocus())
    },
  )

  it("renders a default-open drawer against the requested edge and closes from its button", async () => {
    const user = userEvent.setup()
    render(
      <Drawer side="left" title="Library" defaultOpen>
        My list
      </Drawer>,
    )
    const surface = await screen.findByRole("dialog", { name: "Library" })
    expect(surface).toHaveAttribute("data-side", "left")
    await user.click(within(surface).getByRole("button", { name: "Close" }))
    await waitFor(() => expect(surface).not.toBeInTheDocument())
  })

  it("keeps the focused draft when an open drawer changes edges", async () => {
    const user = userEvent.setup()
    const drawer = (side: "left" | "right" | "bottom") => (
      <Drawer side={side} title="Edit profile" defaultOpen>
        <input aria-label="Display name" />
      </Drawer>
    )
    const { rerender } = render(drawer("right"))
    const input = await screen.findByRole("textbox", { name: "Display name" })
    await user.type(input, "Unsaved")
    for (const side of ["bottom", "left"] as const) {
      rerender(drawer(side))
      expect(screen.getByRole("dialog")).toHaveAttribute("data-side", side)
      expect(screen.getByRole("textbox", { name: "Display name" })).toBe(input)
      expect(input).toHaveValue("Unsaved")
      expect(input).toHaveFocus()
    }
  })

  it("supports a controlled dialog without a trigger", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <Dialog title="Edit profile" open onOpenChange={onOpenChange}>
        Name
      </Dialog>,
    )
    await user.click(await screen.findByRole("button", { name: "Close" }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("supports a bottom sheet with localized labels", async () => {
    const user = userEvent.setup()
    render(
      <Drawer side="bottom" title="Ajustes" defaultOpen closeLabel="Cerrar">
        Cuenta
      </Drawer>,
    )
    const dialog = await screen.findByRole("dialog", { name: "Ajustes" })
    expect(dialog).toHaveAttribute("data-side", "bottom")
    await user.click(screen.getByRole("button", { name: "Cerrar" }))
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })

  it("associates popover content and dismisses on outside click", async () => {
    const user = userEvent.setup()
    render(
      <>
        <Popover title="Team" description="People with access" trigger={<button>Share</button>}>
          Ada
        </Popover>
        <button>Outside</button>
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Share" }))
    const popover = await screen.findByRole("dialog", { name: "Team" })
    expect(popover).toHaveAccessibleDescription("People with access")
    expect(popover).toHaveTextContent("Ada")
    await user.click(screen.getByRole("button", { name: "Outside" }))
    await waitFor(() => expect(popover).not.toBeInTheDocument())
  })

  it("shows a tooltip on keyboard focus and preserves the trigger name", async () => {
    const user = userEvent.setup()
    render(<Tooltip trigger={<button>Archive</button>} content="Move to history" />)
    await user.tab()
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Move to history")
    expect(screen.getByRole("button", { name: "Archive" })).toHaveFocus()
    expect(screen.getByRole("button", { name: "Archive" })).toHaveAccessibleDescription("Move to history")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull())
  })

  it("preserves the original description and avoids accidental form submission", async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <p id="help">Optional action.</p>
        <Tooltip trigger={<button aria-describedby="help">Details</button>} content="Learn more." />
      </form>,
    )
    const details = screen.getByRole("button", { name: "Details" })
    await user.tab()
    await screen.findByRole("tooltip")
    expect(details).toHaveAccessibleDescription("Optional action. Learn more.")
    await user.keyboard("{Enter}")
    expect(submit).not.toHaveBeenCalled()
    expect(details).toHaveAccessibleDescription("Optional action.")
  })
})

describe("Actions and commands", () => {
  it("shares dropdown events with item callbacks and skips disabled options", async () => {
    const user = userEvent.setup()
    const itemAction = vi.fn()
    const action = vi.fn()
    render(
      <DropdownMenu
        trigger={<button>Options</button>}
        onSelect={action}
        items={[
          { id: "copy", label: "Copy", shortcut: "⌘C", disabled: true },
          { id: "delete", label: "Delete", danger: true, icon: <span>!</span>, onSelect: itemAction },
        ]}
      />,
    )
    await user.tab()
    await user.keyboard("{ArrowDown}")
    const menu = await screen.findByRole("menu")
    expect(within(menu).getByText("⌘C")).toBeInTheDocument()
    expect(within(menu).getByRole("menuitem", { name: /Copy/ })).toHaveAttribute("aria-disabled", "true")
    await user.keyboard("{End}{Enter}")
    expect(action).toHaveBeenCalledWith("delete")
    expect(itemAction).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(menu).not.toBeInTheDocument())
  })

  it("groups and filters commands, navigates with keyboard and resets on reopen", async () => {
    const user = userEvent.setup()
    const command = vi.fn()
    const action = vi.fn()
    const toggled = vi.fn()
    render(
      <CommandPalette
        trigger={<button>Find</button>}
        onSelect={action}
        onOpenChange={toggled}
        placeholder="Look up"
        empty="No results"
        items={[
          { id: "new", label: "Create", group: "Compose", shortcut: "⌘N", icon: <span>+</span> },
          { id: "archive", label: "Archive", group: "Messages", keywords: ["history"], onSelect: command },
          { id: "purge", label: "Delete permanently", group: "Messages", disabled: true },
          { id: "save", label: "Save" },
        ]}
      />,
    )
    const button = screen.getByRole("button", { name: "Find" })
    await user.click(button)
    const field = await screen.findByRole("combobox")
    await waitFor(() => expect(field).toHaveFocus())
    expect(field).toHaveAttribute("placeholder", "Look up")
    expect(screen.getByText("Compose")).toBeVisible()
    expect(screen.getByText("Messages")).toBeVisible()
    expect(screen.getAllByRole("option")).toHaveLength(4)
    await user.type(field, "missing")
    expect(screen.getByText("No results")).toBeVisible()
    expect(screen.queryByText("Messages")).toBeNull()
    await user.clear(field)
    await user.type(field, "  HISTORY")
    expect(screen.getAllByRole("option")).toHaveLength(1)
    await user.keyboard("{Enter}")
    expect(command).toHaveBeenCalledOnce()
    expect(action).toHaveBeenCalledWith("archive")
    expect(toggled).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(field).not.toBeInTheDocument())
    await user.click(button)
    expect(await screen.findByRole("combobox")).toHaveValue("")
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus())
    await user.keyboard("{ArrowUp}")
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Save" })).toHaveAttribute("data-highlighted"),
    )
    await user.keyboard("{Enter}")
    expect(action).toHaveBeenLastCalledWith("save")
  })

  it("honors open state and lets a parent dismiss on pointer selection", async () => {
    const user = userEvent.setup()
    function App() {
      const [open, setOpen] = useState(true)
      return <CommandPalette open={open} onOpenChange={setOpen} items={[{ id: "add", label: "New tab" }]} />
    }
    render(<App />)
    await user.click(await screen.findByRole("option", { name: "New tab" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("ignores disabled and hidden results", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <CommandPalette
        defaultOpen
        onSelect={onSelect}
        items={[
          { id: "skip", label: "Disabled", disabled: true },
          { id: "pick", label: "Enabled" },
        ]}
      />,
    )
    await user.type(await screen.findByRole("combobox"), "dis")
    await user.keyboard("{Enter}")
    expect(onSelect).not.toHaveBeenCalled()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})

describe("Toasts", () => {
  function Notify() {
    const toast = useToast()
    const [id, setId] = useState("")
    return (
      <>
        <button
          onClick={() =>
            setId(toast.add({ title: "Saved", description: "Changes synced", tone: "success", timeout: 0 }))
          }
        >
          Save
        </button>
        <button onClick={() => toast.close(id)}>Clear</button>
        <button onClick={() => toast.add({ title: "New message" })}>Message</button>
      </>
    )
  }

  it("announces messages and closes by id or the close button", async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <Notify />
      </ToastProvider>,
    )
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(await screen.findByText("Changes synced")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Clear" }))
    await waitFor(() => expect(screen.queryByText("Changes synced")).toBeNull())
    await user.click(screen.getByRole("button", { name: "Message" }))
    expect(await screen.findByText("New message")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }))
    await waitFor(() => expect(screen.queryByText("New message")).toBeNull())
  })

  it("updates an existing notification instead of duplicating repeated failures", async () => {
    const user = userEvent.setup()
    function Alert() {
      const { add } = useToast()
      return (
        <>
          <button onClick={() => add({ id: "network", title: "Try again", tone: "danger" })}>Retry</button>
          <button onClick={() => add({ id: "network", title: "Reconnecting", tone: "warning" })}>
            Reconnect
          </button>
        </>
      )
    }
    render(
      <ToastProvider closeLabel="Close alert">
        <Alert />
      </ToastProvider>,
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again")
    await user.click(screen.getByRole("button", { name: "Reconnect" }))
    expect(await screen.findByText("Reconnecting")).toBeVisible()
    expect(screen.queryByRole("heading", { name: "Try again" })).toBeNull()
    expect(screen.getAllByRole("button", { name: "Close alert" })).toHaveLength(1)
  })
})

it.each([Dialog, Drawer])("localizes the default close action but respects caller text", (Surface) => {
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <Surface title="Provided title" defaultOpen>
        Provided content
      </Surface>
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "关闭" })).toBeVisible()
  expect(screen.getByText("Provided content")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="en">
      <Surface title="Provided title" defaultOpen>
        Provided content
      </Surface>
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Close" })).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Surface title="Provided title" closeLabel="Dismiss manually" defaultOpen>
        Provided content
      </Surface>
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Dismiss manually" })).toBeVisible()
})
