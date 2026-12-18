import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  Breadcrumbs,
  ButtonGroup,
  FloatingTableOfContents,
  NavigationMenu,
  SkipLink,
  SlideToConfirm,
  SplitButton,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
} from "../src/foundations/navigation"

afterEach(() => vi.restoreAllMocks())

describe("navigation primitives", () => {
  it("groups native buttons and separates a split button's menu from its primary action", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const onSelect = vi.fn()
    render(
      <>
        <ButtonGroup aria-label="Message">
          <button>New</button>
        </ButtonGroup>
        <SplitButton
          actionLabel="Send"
          menuLabel="Send options"
          onAction={onClick}
          items={[{ id: "later", label: "Send later" }]}
          onSelect={onSelect}
        />
      </>,
    )
    expect(
      within(screen.getByRole("group", { name: "Message" })).getByRole("button", { name: "New" }),
    ).toBeEnabled()
    await user.click(screen.getByRole("button", { name: "Send" }))
    expect(onClick).toHaveBeenCalledOnce()
    await user.click(screen.getByRole("button", { name: "Send options" }))
    await user.click(await screen.findByRole("menuitem", { name: "Send later" }))
    expect(onSelect).toHaveBeenCalledWith("later")
    expect(onClick).toHaveBeenCalledOnce()
  })

  it("supports roving keyboard focus for both toggle groups and toolbars", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <>
        <ToggleGroup
          aria-label="Alignment"
          defaultValue={["left"]}
          options={[
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ]}
          onValueChange={onValueChange}
        />
        <Toolbar aria-label="Edit">
          <ToolbarButton>Undo</ToolbarButton>
          <ToolbarButton>Redo</ToolbarButton>
        </Toolbar>
      </>,
    )
    const right = screen.getByRole("button", { name: "Right" })
    await user.tab()
    expect(screen.getByRole("button", { name: "Left" })).toHaveAttribute("aria-pressed", "true")
    await user.keyboard("{ArrowRight} ")
    expect(right).toHaveFocus()
    expect(right).toHaveAttribute("aria-pressed", "true")
    expect(onValueChange).toHaveBeenCalledWith(["right"])
    await user.tab()
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus()
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("button", { name: "Redo" })).toHaveFocus()
  })

  it("exposes the current breadcrumb and a keyboard disclosure with ordinary links", async () => {
    const user = userEvent.setup()
    render(
      <>
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Files" }]} />
        <NavigationMenu
          label="Site"
          items={[{ id: "guides", label: "Guides", links: [{ label: "Keyboard", href: "/keyboard" }] }]}
        />
      </>,
    )
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/")
    expect(screen.getByText("Files")).toHaveAttribute("aria-current", "page")
    const trigger = screen.getByRole("button", { name: "Guides" })
    trigger.focus()
    await user.keyboard("{Enter}")
    expect(await screen.findByRole("link", { name: "Keyboard" })).toHaveAttribute("href", "/keyboard")
    await user.keyboard("{Escape}")
    expect(trigger).toHaveFocus()
  })

  it("focuses a skip target and updates the active contents link without moving focus", () => {
    render(
      <>
        <SkipLink targetId="overview">Skip to overview</SkipLink>
        <FloatingTableOfContents
          items={[
            { id: "overview", label: "Overview" },
            { id: "history", label: "History" },
          ]}
        />
        <h2 id="overview" tabIndex={-1}>
          Overview
        </h2>
        <h2 id="history" tabIndex={-1}>
          History
        </h2>
      </>,
    )
    const overview = screen.getByRole("heading", { name: "Overview" })
    const history = screen.getByRole("heading", { name: "History" })
    overview.scrollIntoView = vi.fn()
    vi.spyOn(overview, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ y: -20 }))
    vi.spyOn(history, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ y: 20 }))
    fireEvent.click(screen.getByRole("link", { name: "Skip to overview" }))
    expect(overview).toHaveFocus()
    expect(overview.scrollIntoView).toHaveBeenCalledOnce()
    act(() => window.dispatchEvent(new Event("scroll")))
    expect(screen.getByRole("link", { name: "History" })).toHaveAttribute("aria-current", "location")
    expect(overview).toHaveFocus()
  })
})

describe("SlideToConfirm", () => {
  it("cancels an incomplete or interrupted drag and confirms a completed release once", () => {
    const onConfirm = vi.fn()
    render(
      <SlideToConfirm confirmTitle="Archive project?" onConfirm={onConfirm}>
        Slide to archive
      </SlideToConfirm>,
    )
    const handle = screen.getByRole("button", { name: "Slide to archive" })
    vi.spyOn(handle, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ width: 44, height: 44 }))
    vi.spyOn(handle.parentElement!, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 240, height: 44 }),
    )
    const start = { isPrimary: true, button: 0, pointerId: 1, clientX: 22, clientY: 22 }
    const nearEnd = { ...start, clientX: 210 }
    fireEvent.pointerDown(handle, start)
    fireEvent.pointerUp(handle, { ...start, clientX: 80 })
    fireEvent.click(handle, { detail: 1 })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.pointerDown(handle, start)
    fireEvent.pointerMove(handle, nearEnd)
    fireEvent.pointerCancel(handle, nearEnd)
    fireEvent.pointerUp(handle, nearEnd)
    expect(onConfirm).not.toHaveBeenCalled()
    fireEvent.pointerDown(handle, start)
    fireEvent.pointerMove(handle, nearEnd)
    fireEvent.pointerUp(handle, nearEnd)
    fireEvent.click(handle, { detail: 1 })
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("uses explicit confirmation for keyboard and tap activation", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(
      <SlideToConfirm confirmTitle="Archive project?" onConfirm={onConfirm}>
        Slide to archive
      </SlideToConfirm>,
    )
    const handle = screen.getByRole("button", { name: "Slide to archive" })
    await user.tab()
    expect(handle).toHaveFocus()
    await user.keyboard("{Enter}")
    const dialog = screen.getByRole("dialog", { name: "Archive project?" })
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus())
    await user.keyboard("{Escape}")
    await waitFor(() => expect(handle).toHaveFocus())
    expect(onConfirm).not.toHaveBeenCalled()
    fireEvent.click(handle, { detail: 1 })
    await user.click(screen.getByRole("button", { name: /^Confirm$/ }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
