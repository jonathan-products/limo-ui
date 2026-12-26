import { useState } from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { SelectableCardGroup, LimoLocaleProvider } from "@limo-ui/react"
import Example from "../site/examples/SelectableCardGroup"

const options = [
  { value: "instant", label: "Instant", description: "As updates arrive" },
  { value: "daily", label: "Daily", description: "Every morning" },
  { value: "weekly", label: "Weekly", disabled: true },
]
const group = { label: "Schedule", name: "schedule", options }

describe("SelectableCardGroup", () => {
  it("wraps around unavailable radios once, leaving a controlled veto and modified keys intact", () => {
    const change = vi.fn()
    const { rerender } = render(<SelectableCardGroup {...group} value="daily" onValueChange={change} />)
    const [instant, daily, weekly] = screen.getAllByRole("radio")
    expect([instant.tabIndex, daily.tabIndex, weekly.tabIndex]).toEqual([-1, 0, -1])
    daily.focus()
    fireEvent.keyDown(daily, { key: "ArrowDown" })
    expect(instant).toHaveFocus()
    expect(change).toHaveBeenCalledExactlyOnceWith("instant")
    expect(daily).toBeChecked()
    rerender(<SelectableCardGroup {...group} value="instant" onValueChange={change} />)
    fireEvent.keyDown(instant, { key: "ArrowUp", altKey: true })
    expect(instant).toHaveFocus()
    fireEvent.keyDown(instant, { key: "ArrowUp" })
    expect(daily).toHaveFocus()
    expect(change).toHaveBeenCalledTimes(2)
    expect(change).toHaveBeenLastCalledWith("daily")
    rerender(<SelectableCardGroup {...group} value="weekly" onValueChange={change} />)
    expect(instant.tabIndex).toBe(0)
  })

  it("follows the rendered RTL direction and keeps one enabled radio quiet", () => {
    const change = vi.fn()
    const choices = [...options, { value: "monthly", label: "Monthly" }]
    const { rerender } = render(
      <SelectableCardGroup {...group} options={choices} value="daily" onValueChange={change} />,
    )
    const [instant, daily, , monthly] = screen.getAllByRole("radio")
    daily.closest<HTMLElement>(".limo-selectable-cards-list")!.style.direction = "rtl"
    fireEvent.keyDown(daily, { key: "ArrowLeft" })
    expect(monthly).toHaveFocus()
    fireEvent.keyDown(daily, { key: "ArrowRight" })
    expect(instant).toHaveFocus()
    expect(change.mock.calls).toEqual([["monthly"], ["instant"]])
    rerender(
      <SelectableCardGroup {...group} options={[options[0]]} value="instant" onValueChange={change} />,
    )
    fireEvent.keyDown(instant, { key: "ArrowDown" })
    expect(change).toHaveBeenCalledTimes(2)
  })

  it("names options separately from details, supports a host veto and never clears a selected radio", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const view = (value: string | null) => (
      <SelectableCardGroup {...group} value={value} onValueChange={change} />
    )
    const { rerender } = render(view(null))
    const radios = within(screen.getByRole("radiogroup", { name: "Schedule" }))
    const instant = radios.getByRole("radio", { name: "Instant" })
    expect(instant).toHaveAccessibleDescription("As updates arrive")
    await user.click(screen.getByText("As updates arrive"))
    expect(change).toHaveBeenCalledExactlyOnceWith("instant")
    expect(instant).not.toBeChecked()
    rerender(view("instant"))
    expect(instant).toBeChecked()
    expect(instant).toHaveFocus()
    await user.click(instant)
    const weekly = radios.getByRole("radio", { name: "Weekly" })
    expect(weekly).toBeDisabled()
    await user.click(screen.getByText("Weekly"))
    expect(change).toHaveBeenCalledTimes(1)
  })

  it("retains identity and focus through translation and reconciles duplicate, stale and empty options", () => {
    const view = (items: typeof options) => (
      <SelectableCardGroup {...group} options={items} value="instant" onValueChange={vi.fn()} />
    )
    const { rerender } = render(view(options))
    const focused = screen.getByRole("radio", { name: "Instant" })
    focused.focus()
    rerender(view([{ ...options[0], label: "即时推送" }, ...options]))
    expect(screen.getAllByRole("radio")).toHaveLength(3)
    expect(focused).toHaveAccessibleName("即时推送")
    expect(focused).toHaveFocus()
    rerender(view(options.slice(1)))
    expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument()
    rerender(view([]))
    expect(screen.getByRole("radiogroup")).toHaveTextContent("No options")
    expect(screen.queryByRole("radio")).toBeNull()
    rerender(<LimoLocaleProvider locale="zh-CN">{view([])}</LimoLocaleProvider>)
    expect(screen.getByRole("radiogroup")).toHaveTextContent("暂无选项")
  })

  it("requests multiple changes in option order without mutating the caller's values", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const value = Object.freeze(["daily", "weekly", "daily", "unavailable"])
    const { rerender } = render(
      <SelectableCardGroup {...group} multiple value={value} onValueChange={change} />,
    )
    const choices = within(screen.getByRole("group", { name: "Schedule" }))
    const instant = choices.getByRole("checkbox", { name: "Instant" })
    instant.focus()
    await user.keyboard(" ")
    expect(change).toHaveBeenLastCalledWith(["instant", "daily", "weekly"])
    expect(instant).not.toBeChecked()
    await user.click(screen.getByText("Daily"))
    expect(change).toHaveBeenLastCalledWith(["weekly"])
    rerender(<SelectableCardGroup {...group} multiple value={value} onValueChange={change} disabled />)
    expect(instant).toBeDisabled()
    await user.click(instant)
    expect(change).toHaveBeenCalledTimes(2)
  })

  it("submits only enabled selections and retains the controlled values across native reset", async () => {
    function Schedules() {
      const [schedule, setSchedule] = useState("daily")
      const [copies, setCopies] = useState(["instant", "weekly"])
      return (
        <form aria-label="Preferences">
          <SelectableCardGroup {...group} value={schedule} onValueChange={setSchedule} />
          <SelectableCardGroup {...group} name="copies" multiple value={copies} onValueChange={setCopies} />
          <button type="reset">Reset</button>
        </form>
      )
    }
    const user = userEvent.setup()
    render(<Schedules />)
    const form = screen.getByRole<HTMLFormElement>("form")
    const submitted = () => [...new FormData(form)]
    expect(submitted()).toEqual([
      ["schedule", "daily"],
      ["copies", "instant"],
    ])
    await user.click(screen.getByRole("radio", { name: "Instant" }))
    await user.click(screen.getByRole("checkbox", { name: "Daily" }))
    const expected = [
      ["schedule", "instant"],
      ["copies", "instant"],
      ["copies", "daily"],
    ]
    expect(submitted()).toEqual(expected)
    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(submitted()).toEqual(expected)
  })
})

it("keeps separate preview instances independent across locale changes", async () => {
  const user = userEvent.setup()
  const view = (locale: "en" | "zh-CN") => (
    <LimoLocaleProvider locale={locale}>
      <Example />
      <Example />
    </LimoLocaleProvider>
  )
  const { rerender } = render(view("en"))
  const [first, second] = screen.getAllByRole("radiogroup", { name: "Delivery schedule" })
  const chosen = within(first).getByRole("radio", { name: "Instant" })
  await user.click(chosen)
  expect(chosen).toBeChecked()
  expect(within(second).getByRole("radio", { name: "Daily digest" })).toBeChecked()
  rerender(view("zh-CN"))
  expect(chosen).toHaveFocus()
  expect(chosen).toHaveAccessibleName("即时推送")
  expect(chosen).toHaveAccessibleDescription("有新消息时立即通知")
  expect(chosen).toBeChecked()
  expect(within(second).getByRole("radio", { name: "每日摘要" })).toBeChecked()
})
