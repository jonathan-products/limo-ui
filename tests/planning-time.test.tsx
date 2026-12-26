import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ActivityTimeline, EventCalendar, LimoLocaleProvider } from "../src"

const day = new Date(2026, 11, 16)
const items = [
  {
    id: "a",
    title: "Opening",
    date: new Date("2026-12-16T00:00:00Z"),
    endDate: new Date("2026-12-16T01:30:00Z"),
  },
  {
    id: "b",
    title: "Handoff",
    date: new Date("2026-12-16T00:30:00Z"),
    endDate: new Date("2026-12-16T02:30:00Z"),
  },
  {
    id: "c",
    title: "Close",
    date: new Date("2026-12-16T01:30:00Z"),
    endDate: new Date("2026-12-16T03:00:00Z"),
  },
]
const agenda = () => within(screen.getByRole("region", { name: "Agenda" }))

describe("EventCalendar time grid", () => {
  it("assigns concurrent events separate lanes, reuses touching boundaries and shares duration with the agenda", () => {
    render(
      <EventCalendar
        events={[items[2], items[0], items[1]]}
        defaultView="week"
        timeZone="Asia/Shanghai"
        defaultValue={day}
      />,
    )
    const first = screen.getByRole("button", { name: /Opening.*08:00.*09:30.*1 hr 30 min/ })
    const middle = screen.getByRole("button", { name: /Handoff.*08:30.*10:30/ })
    expect(first).toHaveAttribute("data-lane", "0")
    expect(middle).toHaveAttribute("data-lane", "1")
    expect(screen.getByRole("button", { name: /Close.*09:30/ })).toHaveAttribute("data-lane", "0")
    expect(agenda().getAllByRole("listitem")[0]).toHaveTextContent("1 hr 30 min")
    fireEvent.click(middle)
    expect(middle).toHaveAttribute("aria-pressed", "true")
    expect(agenda().getByText("Handoff").closest("li")).toHaveAttribute("aria-current", "true")
    fireEvent.click(screen.getByRole("radio", { name: "Day" }))
    expect(screen.getByRole("radio", { name: "Day" })).toBeChecked()
    expect(agenda().getAllByRole("listitem")).toHaveLength(3)
    fireEvent.click(screen.getByRole("button", { name: "Next day" }))
    expect(agenda().getByText("No events")).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }))
    expect(agenda().getAllByRole("listitem")).toHaveLength(3)
  })
  it("moves each instant onto its real local date while respecting a controlled host and disabled days", () => {
    const change = vi.fn()
    const config = {
      events: items,
      value: day,
      onValueChange: change,
      defaultView: "week" as const,
      disabled: new Date(2026, 11, 17),
    }
    const view = render(<EventCalendar {...config} timeZone="UTC" />)
    expect(agenda().getByText("Opening")).toBeVisible()
    view.rerender(<EventCalendar {...config} timeZone="America/Los_Angeles" />)
    expect(agenda().getByText("No events")).toBeVisible()
    expect(screen.getByRole("button", { name: /December 17, 2026/ })).toBeDisabled()
    const shift = screen.getByRole("button", { name: /Opening.*16:00.*17:30/ })
    fireEvent.click(shift)
    expect(change.mock.calls[0][0].getDate()).toBe(15)
    expect(shift).toHaveAttribute("aria-pressed", "false")
    expect(agenda().getByText("No events")).toBeVisible()
    view.rerender(
      <EventCalendar {...config} value={new Date(2026, 11, 15)} timeZone="America/Los_Angeles" />,
    )
    expect(agenda().getByText("Opening")).toBeVisible()
  })
  it("skips disabled weekends in both directions and stops at the allowed month", () => {
    const change = vi.fn()
    render(
      <EventCalendar
        events={[]}
        defaultView="day"
        defaultValue={new Date(2026, 11, 18)}
        disabled={[{ dayOfWeek: [0, 6] }, { after: new Date(2026, 11, 21) }]}
        endMonth={day}
        onValueChange={change}
      />,
    )
    const next = screen.getByRole("button", { name: "Next day" })
    expect(next).toBeEnabled()
    fireEvent.click(next)
    expect(agenda().getByText("Monday, December 21, 2026")).toBeVisible()
    expect(next).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }))
    expect(agenda().getByText("Friday, December 18, 2026")).toBeVisible()
    expect(change.mock.calls.map(([date]) => date.getDate())).toEqual([21, 18])
  })
  it("keeps paging into adjacent weeks when the preferred weekday is disabled", () => {
    render(
      <EventCalendar
        events={[]}
        defaultValue={day}
        defaultView="week"
        disabled={[new Date(2026, 11, 23), new Date(2026, 11, 17)]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Next week" }))
    expect(agenda().getByText("Thursday, December 24, 2026")).toBeVisible()
    expect(screen.getByRole("button", { name: /December 23, 2026/ })).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Previous week" }))
    expect(agenda().getByText("Wednesday, December 16, 2026")).toBeVisible()
  })
  it("stays within the destination week at its edge and bounds an all-disabled search", () => {
    const anchor = new Date(2026, 11, 20)
    const view = render(
      <EventCalendar
        events={[]}
        defaultView="week"
        defaultValue={anchor}
        weekStartsOn={1}
        disabled={new Date(2026, 11, 27)}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Next week" }))
    expect(agenda().getByText("Saturday, December 26, 2026")).toBeVisible()
    const blocked = vi.fn(() => true)
    view.rerender(<EventCalendar events={[]} view="week" value={anchor} disabled={blocked} />)
    expect(screen.getByRole("button", { name: "Next week" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Previous week" })).toBeDisabled()
    expect(blocked.mock.calls.length).toBeLessThan(750)
  })
  it("keeps the inferred schedule, selected date and focused button across empty refreshes", () => {
    const renderEvents = (events: typeof items) => <EventCalendar events={events} defaultValue={day} />
    const view = render(renderEvents([]))
    expect(screen.queryByRole("radio", { name: "Week" })).toBeNull()
    view.rerender(renderEvents(items))
    expect(screen.getByRole("radio", { name: "Week" })).toBeChecked()
    const date = screen.getByRole("button", { name: /December 15, 2026/ })
    fireEvent.click(date)
    date.focus()
    view.rerender(renderEvents([]))
    expect(date).toHaveFocus()
    expect(date).toHaveAttribute("aria-pressed", "true")
    expect(agenda().getByText("No events")).toBeVisible()
    view.rerender(renderEvents(items))
    expect(date).toHaveFocus()
    expect(agenda().getByText("Tuesday, December 15, 2026")).toBeVisible()
    view.rerender(<EventCalendar events={[]} defaultValue={day} view="month" />)
    expect(screen.getByRole("radio", { name: "Month" })).toBeChecked()
    expect(agenda().getByText("Tuesday, December 15, 2026")).toBeVisible()
  })
  it("splits a midnight crossing at the day boundary without counting an event ending exactly at midnight twice", () => {
    const late = {
      id: "late",
      title: "Night",
      date: new Date("2026-12-15T23:00Z"),
      endDate: new Date("2026-12-16T01:00Z"),
    }
    render(
      <EventCalendar
        events={[
          late,
          { ...late, id: "done", title: "Yesterday", endDate: new Date("2026-12-16T00:00Z") },
          { ...late, id: "invalid", title: "Incorrect", endDate: new Date(0) },
        ]}
        defaultView="week"
        timeZone="Bad/Zone"
        defaultValue={day}
      />,
    )
    expect(screen.getAllByRole("button", { name: /Night.*2 hr/ })).toHaveLength(2)
    expect(agenda().getAllByRole("listitem")).toHaveLength(1)
    expect(agenda().getByText("Night")).toBeVisible()
    expect(screen.queryByText("Incorrect")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Next week" }))
    expect(agenda().getByText("No events")).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "Previous week" }))
    expect(agenda().getByText("Night")).toBeVisible()
  })
  it("keeps late events on their civil day and contextualizes all-day entries", () => {
    const late = {
      id: "late",
      title: "Night watch",
      date: new Date("2026-12-16T23:58Z"),
      endDate: new Date("2026-12-17T00:00Z"),
    }
    const notice = {
      id: "notice",
      title: "Notice",
      href: "#notice",
      date: day,
      details: "Read before starting",
    }
    const change = vi.fn()
    render(
      <EventCalendar
        events={[late, notice]}
        timeZone="UTC"
        onViewChange={change}
        defaultView="day"
        defaultValue={day}
      />,
    )
    expect(screen.queryByText("25:00")).toBeNull()
    expect(screen.queryByText("24:00")).toBeNull()
    const target = screen.getByRole("button", { name: /Night watch.*23:58.*2 min/ })
    expect(within(target).getByText("2 min")).toBeVisible()
    const extent = target.querySelector<HTMLElement>(".limo-shift-extent")!
    // The last half hour stays tappable, but only its last two minutes are occupied.
    expect(parseFloat(target.style.inlineSize)).toBeCloseTo((100 * 30) / 180)
    expect(parseFloat(extent.style.insetInlineStart)).toBeCloseTo((100 * 28) / 30)
    expect(parseFloat(extent.style.inlineSize)).toBeCloseTo((100 * 2) / 30)
    fireEvent.click(target)
    expect(agenda().getByText("Night watch").closest("li")).toHaveAttribute("aria-current", "true")
    expect(agenda().getByRole("link", { name: "Notice" })).toHaveAttribute("href", "#notice")
    expect(agenda().getByText("All day")).toBeVisible()
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    expect(change).toHaveBeenCalledWith("month")
    expect(agenda().getByText("2 min")).toBeVisible()
  })
  it("positions short intervals at their actual start within independent targets", () => {
    const early = {
      id: "early",
      title: "Standup",
      date: new Date("2026-12-16T09:00Z"),
      endDate: new Date("2026-12-16T09:10Z"),
    }
    const nearby = {
      ...early,
      id: "nearby",
      title: "Chat",
      date: early.endDate,
      endDate: new Date("2026-12-16T09:15Z"),
    }
    render(<EventCalendar defaultView="day" defaultValue={day} events={[early, nearby]} />)
    const first = screen.getByRole("button", { name: /Standup/ })
    const second = screen.getByRole("button", { name: /Chat/ })
    const extent = first.querySelector<HTMLElement>(".limo-shift-extent")!
    expect(parseFloat(extent.style.insetInlineStart)).toBe(0)
    expect(parseFloat(extent.style.inlineSize)).toBeCloseTo(100 / 3)
    expect(second.getAttribute("data-lane")).not.toEqual(first.getAttribute("data-lane"))
  })
  it("shares the same instant in translated views and accepts a controlled view veto", () => {
    const change = vi.fn()
    render(
      <LimoLocaleProvider locale="zh-CN">
        <EventCalendar
          events={items}
          view="day"
          onViewChange={change}
          defaultValue={day}
          timeZone="UTC"
          timeZoneOptions={[{ value: "UTC", label: "UTC" }]}
          onTimeZoneChange={vi.fn()}
        />
      </LimoLocaleProvider>,
    )
    fireEvent.click(screen.getByRole("radio", { name: "周" }))
    expect(change).toHaveBeenCalledWith("week")
    expect(screen.getByRole("radio", { name: "日" })).toBeChecked()
    expect(screen.getByRole("button", { name: /Opening.*1 小时 30 分钟/ })).toBeVisible()
  })
  it("measures real duration across the repeated hour and keeps both UTC offsets visible", () => {
    const event = {
      id: "dst",
      title: "Night watch",
      date: new Date("2026-11-01T05:30Z"),
      endDate: new Date("2026-11-01T06:30Z"),
    }
    render(
      <EventCalendar
        events={[event]}
        defaultView="day"
        timeZone="America/New_York"
        defaultValue={new Date(2026, 10, 1)}
      />,
    )
    const row = agenda().getByRole("listitem")
    expect(row).toHaveTextContent("1 hr")
    expect(row).toHaveTextContent(/GMT-4.*GMT-5/)
  })
})
const running = {
  id: "run",
  title: "Running",
  dateTime: "2026-12-16T01:00:00Z",
  timeLabel: "01:00",
  timeMode: "elapsed" as const,
}
const event = { ...running, id: "opened", title: "Started", timeMode: "relative" as const }
describe("ActivityTimeline clocks", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })
  it("recomputes from the original instant on resume, translates without resetting and freezes at completion", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-16T01:02:00Z"))
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
    const view = render(<ActivityTimeline items={[event, running]} />)
    const timer = screen.getByRole("timer")
    expect(timer).toHaveAttribute("aria-live", "off")
    expect(timer).toHaveTextContent("00:02:00")
    expect(screen.getByText("2 minutes ago")).toHaveAttribute("datetime", running.dateTime)
    act(() => vi.advanceTimersByTime(1000))
    expect(timer).toHaveTextContent("00:02:01")
    visibility.mockReturnValue("hidden")
    fireEvent(document, new Event("visibilitychange"))
    vi.setSystemTime(new Date("2026-12-16T03:02:23Z"))
    visibility.mockReturnValue("visible")
    fireEvent(document, new Event("visibilitychange"))
    expect(timer).toHaveTextContent("02:02:23")
    view.rerender(
      <LimoLocaleProvider locale="zh-CN">
        <ActivityTimeline items={[event, running]} />
      </LimoLocaleProvider>,
    )
    expect(screen.getByText(/2小时前/)).toHaveAttribute("datetime", running.dateTime)
    expect(screen.getByRole("timer")).toHaveTextContent("02:02:23")
    view.rerender(<ActivityTimeline items={[{ ...running, completedAt: "2026-12-16T01:10:00Z" }]} />)
    act(() => vi.advanceTimersByTime(10000))
    expect(screen.getByRole("timer")).toHaveTextContent("00:10:00")
    expect(vi.getTimerCount()).toBe(0)
  })
  it("keeps host labels for SSR, invalid dates and timezone-free input", () => {
    expect(renderToString(<ActivityTimeline items={[running]} />)).toContain("01:00")
    render(
      <ActivityTimeline
        items={[
          { ...running, dateTime: "2026-12-16T01:00" },
          { ...event, dateTime: "bad", timeLabel: "Unknown" },
        ]}
      />,
    )
    expect(screen.getByText("01:00")).toBeVisible()
    expect(screen.getByText("Unknown")).toBeVisible()
    expect(screen.queryByRole("timer")).toBeNull()
  })
})
