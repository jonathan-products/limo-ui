import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import {
  AccountMenu,
  AppShell,
  MobileTabBar,
  PageHeader,
  ResizablePanels,
  Sidebar,
  WorkspaceSwitcher,
} from "../src/applications/workspace"

describe("workspace navigation", () => {
  it("composes a page with skip link, navigation, current item and a level-one title", async () => {
    const user = userEvent.setup()
    render(
      <AppShell
        navigation={
          <Sidebar
            label="Sections"
            sections={[{ links: [{ id: "notes", label: "Notes", href: "/notes", current: true }] }]}
          />
        }
      >
        <PageHeader
          title="Notes"
          description="Browse your shared notes."
          actions={<button>New note</button>}
        />
      </AppShell>,
    )
    await user.tab()
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("main")).toHaveFocus()
    const sections = screen.getByRole("navigation", { name: "Sections" })
    expect(within(sections).getByRole("link", { name: "Notes" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { name: "Notes", level: 1 })).toBeVisible()
    expect(screen.getByRole("button", { name: "New note" })).toBeVisible()
  })

  it("opens workspace and account menus, and reports item actions to the host", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const accountAction = vi.fn()
    render(
      <>
        <WorkspaceSwitcher
          workspaces={[
            { id: "m", name: "Mosaic" },
            { id: "l", name: "Limo" },
          ]}
          value="l"
          onValueChange={change}
        />
        <AccountMenu
          name="Avery"
          fallback="AC"
          items={[{ id: "settings", label: "Settings" }]}
          onSelect={accountAction}
        />
      </>,
    )
    await user.click(screen.getByRole("button", { name: "Switch workspace: Limo" }))
    await user.click(await screen.findByRole("menuitem", { name: "Mosaic" }))
    expect(change).toHaveBeenCalledWith("m")
    await user.click(screen.getByRole("button", { name: "Account menu: Avery" }))
    await user.click(await screen.findByRole("menuitem", { name: "Settings" }))
    expect(accountAction).toHaveBeenCalledWith("settings")
  })

  it("supports native route links in an adaptive tab bar", () => {
    render(
      <MobileTabBar
        label="Shortcuts"
        items={[{ id: "home", label: "Home", href: "/", icon: <span>•</span>, current: true }]}
      />,
    )
    const tab = within(screen.getByRole("navigation", { name: "Shortcuts" })).getByRole("link", {
      name: "Home",
    })
    expect(tab).toHaveAttribute("href", "/")
    expect(tab).toHaveAttribute("aria-current", "page")
  })
})

describe("ResizablePanels", () => {
  it("adjusts the split with arrow keys and clamps to the supplied bounds", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <ResizablePanels
        label="Resize editor"
        primary="List"
        secondary="Preview"
        min={25}
        max={65}
        onSizeChange={change}
      />,
    )
    const separator = screen.getByRole("separator", { name: "Resize editor" })
    expect(separator).toHaveAttribute("aria-valuenow", "50")
    await user.tab()
    await user.keyboard("{ArrowRight}")
    expect(separator).toHaveAttribute("aria-valuenow", "55")
    await user.keyboard("{End}{ArrowRight}")
    expect(separator).toHaveAttribute("aria-valuenow", "65")
    expect(change.mock.calls).toEqual([[55], [65]])
    await user.keyboard("{Home}")
    expect(separator).toHaveAttribute("aria-valuenow", "25")
    expect(screen.getByText("Preview")).toBeVisible()
  })

  it.each(["horizontal", "vertical"] as const)("excludes the %s handle from pane travel", (orientation) => {
    render(<ResizablePanels label="Resize" primary="List" secondary="Preview" orientation={orientation} />)
    const handle = screen.getByRole("separator")
    const vertical = orientation === "vertical"
    vi.spyOn(handle.parentElement!, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 224, height: 224 }),
    )
    vi.spyOn(handle, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: vertical ? 224 : 24, height: vertical ? 24 : 224 }),
    )
    const pointer = { isPrimary: true, pointerId: 4, button: 0, clientX: 112, clientY: 112 }
    fireEvent.pointerDown(handle, pointer)
    fireEvent.pointerMove(handle, { ...pointer, [vertical ? "clientY" : "clientX"]: 172 })
    expect(handle).toHaveAttribute("aria-valuenow", "80")
    fireEvent.pointerUp(handle, pointer)
  })

  it("resizes on pointer movement and restores the starting split on cancellation", () => {
    const change = vi.fn()
    render(
      <ResizablePanels label="Resize panel" primary="List" secondary="Preview" onSizeChange={change} />,
    )
    const separator = screen.getByRole("separator", { name: "Resize panel" })
    vi.spyOn(separator.parentElement!, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 250 }),
    )
    const pointer = { isPrimary: true, pointerId: 1, button: 0, clientX: 125 }
    fireEvent.pointerDown(separator, pointer)
    fireEvent.pointerMove(separator, { ...pointer, clientX: 175 })
    expect(separator).toHaveAttribute("aria-valuenow", "70")
    fireEvent.pointerCancel(separator, pointer)
    expect(separator).toHaveAttribute("aria-valuenow", "50")
    expect(change.mock.calls).toEqual([[70], [50]])
  })
})

it("keeps the sidebar link and workspace selection stable under locale changes", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  function View({ chinese }: { chinese: boolean }) {
    return (
      <LimoLocaleProvider locale={chinese ? "zh-CN" : "en"}>
        <AppShell
          navigation={
            <Sidebar
              label="Host navigation"
              sections={[
                {
                  id: "library",
                  title: chinese ? "组件库" : "Library",
                  links: [{ id: "notes", label: chinese ? "笔记" : "Notes", href: "/notes" }],
                },
              ]}
            />
          }
        >
          <WorkspaceSwitcher
            workspaces={[
              { id: "studio", name: "Raw studio" },
              { id: "personal", name: "Personal" },
            ]}
            value="studio"
            onValueChange={change}
          />
        </AppShell>
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View chinese={false} />)
  const link = screen.getByRole("link", { name: "Notes" })
  link.focus()
  rerender(<View chinese />)
  expect(screen.getByRole("link", { name: "笔记" })).toBe(link)
  expect(link).toHaveFocus()
  expect(screen.getByRole("link", { name: "跳至内容" })).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "切换工作区：Raw studio" }))
  await user.click(await screen.findByRole("menuitem", { name: "Personal" }))
  expect(change).toHaveBeenCalledWith("personal")
})
