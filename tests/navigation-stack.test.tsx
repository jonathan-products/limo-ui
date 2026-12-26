import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import { NavigationStack, type NavigationStackScreen } from "../src/foundations/NavigationStack"

const screens: NavigationStackScreen[] = [
  {
    id: "root",
    title: "Settings",
    render: ({ push }) => (
      <>
        <button onClick={() => push("alerts")}>First link</button>
        <button onClick={() => push("alerts")}>Second link</button>
        <button onClick={() => push("invalid")}>Invalid link</button>
      </>
    ),
  },
  {
    id: "alerts",
    title: "Alerts",
    render: ({ push }) => (
      <>
        <input aria-label="Draft" defaultValue="Work" />
        <button onClick={() => push("quiet")}>Choose hours</button>
        <button onClick={() => push("root")}>Cycle</button>
      </>
    ),
  },
  {
    id: "quiet",
    title: "Quiet hours",
    render: ({ backToRoot, back }) => (
      <>
        <button onClick={backToRoot}>Finish</button>
        <button onClick={back}>Previous</button>
        <input aria-label="Editor" onKeyDown={(event) => event.preventDefault()} />
      </>
    ),
  },
]
const demo = { label: "Account", screens }
const button = (name: string) => screen.getByRole("button", { name })
const title = (name: string) => screen.getByRole("heading", { name })

describe("NavigationStack", () => {
  it("retains parent state while hidden, blocks its actions and restores the exact links", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(<NavigationStack {...demo} onValueChange={change} />)
    const link = button("Second link")
    await user.click(link)
    expect(title("Alerts")).toHaveFocus()
    expect(link.closest("[inert]")).not.toBeNull()
    expect(screen.queryByRole("heading", { name: "Settings" })).toBeNull()
    const input = screen.getByRole("textbox")
    await user.type(input, " inbox")
    const hours = button("Choose hours")
    await user.click(hours)
    fireEvent.click(link)
    expect(title("Quiet hours")).toHaveFocus()
    await user.keyboard("{Escape}")
    expect(hours).toHaveFocus()
    expect(screen.getByRole("textbox")).toBe(input)
    expect(input).toHaveValue("Work inbox")
    await user.click(button("Back to Settings"))
    expect(link).toHaveFocus()
    await user.keyboard("{Escape}")
    expect(change.mock.calls.map(([path]) => path)).toEqual([
      ["root", "alerts"],
      ["root", "alerts", "quiet"],
      ["root", "alerts"],
      ["root"],
    ])
  })
  it("leaves vetoed navigation alone and keeps focus moved outside during a host update", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (path: readonly string[]) => (
      <>
        <button>Neighbor</button>
        <NavigationStack {...demo} value={path} onValueChange={change} />
      </>
    )
    const { rerender } = render(view(Object.freeze(["root"])))
    await user.click(button("First link"))
    expect(button("First link")).toHaveFocus()
    expect(change).toHaveBeenCalledExactlyOnceWith(["root", "alerts"])
    await user.click(button("Neighbor"))
    rerender(view(["root", "alerts"]))
    expect(button("Neighbor")).toHaveFocus()
    await user.click(button("Back to Settings"))
    expect(change).toHaveBeenLastCalledWith(["root"])
    expect(title("Alerts")).toBeVisible()
  })
  it("returns directly to the root and retains local state when a visited screen is reopened", async () => {
    const user = userEvent.setup()
    render(<NavigationStack {...demo} />)
    await user.click(button("First link"))
    await user.type(screen.getByRole("textbox"), " chat")
    await user.click(button("Choose hours"))
    await user.click(button("Finish"))
    expect(button("First link")).toHaveFocus()
    await user.click(button("Second link"))
    expect(screen.getByRole("textbox")).toHaveValue("Work chat")
  })
  it("respects nested Escape handling, composition and localized deep links", async () => {
    const user = userEvent.setup()
    render(
      <LimoLocaleProvider locale="zh-CN">
        <NavigationStack {...demo} defaultValue={["root", "alerts", "quiet"]} />
      </LimoLocaleProvider>,
    )
    expect(button("返回 Alerts")).toBeVisible()
    await user.click(screen.getByRole("textbox"))
    await user.keyboard("{Escape}")
    fireEvent.keyDown(button("Previous"), { key: "Escape", isComposing: true })
    expect(title("Quiet hours")).toBeVisible()
    await user.click(button("Previous"))
    expect(title("Alerts")).toHaveFocus()
    await user.keyboard("{Escape}")
    expect(title("Settings")).toHaveFocus()
  })
  it("ignores unknown pushes, cycles and stale paths, including a removed trigger", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const { rerender } = render(
      <NavigationStack {...demo} defaultValue={["root", "missing", "alerts"]} onValueChange={change} />,
    )
    await user.click(button("Invalid link"))
    expect(change).not.toHaveBeenCalled()
    await user.click(button("First link"))
    await user.click(button("Cycle"))
    expect(change).toHaveBeenCalledTimes(1)
    rerender(
      <NavigationStack
        {...demo}
        screens={[{ ...screens[0], render: () => "No link" }, ...screens.slice(1)]}
      />,
    )
    await user.click(button("Back to Settings"))
    expect(title("Settings")).toHaveFocus()
    rerender(<NavigationStack {...demo} screens={[]} />)
    expect(screen.queryByRole("heading")).toBeNull()
  })
})

it("excludes inactive required controls from outer form validation and submission", async () => {
  const user = userEvent.setup()
  const path: NavigationStackScreen[] = [
    {
      id: "home",
      title: "Home",
      render: ({ push }) => (
        <button type="button" onClick={() => push("edit")}>
          Edit
        </button>
      ),
    },
    { id: "edit", title: "Edit", render: () => <input required name="detail" aria-label="Detail" /> },
  ]
  render(
    <form aria-label="Profile">
      <NavigationStack label="Actions" screens={path} />
    </form>,
  )
  const form = screen.getByRole("form") as HTMLFormElement
  await user.click(screen.getByRole("button", { name: "Edit" }))
  expect(form.checkValidity()).toBe(false)
  await user.click(screen.getByRole("button", { name: "Back to Home" }))
  expect(form.checkValidity()).toBe(true)
  expect(new FormData(form).has("detail")).toBe(false)
  await user.click(screen.getByRole("button", { name: "Edit" }))
  await user.type(screen.getByRole("textbox"), "Saved")
  expect(new FormData(form).get("detail")).toBe("Saved")
})
