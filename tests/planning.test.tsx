import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { LimoLocaleProvider } from "../src/locale"
import { describe, expect, it, vi } from "vitest"
import {
  ActivityTimeline,
  AssigneePicker,
  CommentThread,
  EventCalendar,
  GanttTimeline,
  KanbanBoard,
  LivePresence,
  MeetingScheduler,
  NotificationCenter,
  SortableList,
} from "../src/applications/planning"

describe("planning", () => {
  it("moves cards with a keyboard-friendly control and keeps focus on the moved card", async () => {
    const user = userEvent.setup()
    const columns = [
      { id: "todo", title: "To do" },
      { id: "done", title: "Done" },
    ]
    function Board() {
      const [columnId, setColumnId] = useState("todo")
      return (
        <KanbanBoard
          columns={columns}
          cards={[{ id: "draft", title: "Write the draft", columnId }]}
          onMove={(_, next) => setColumnId(next)}
        />
      )
    }
    render(<Board />)
    const move = screen.getByRole("combobox", { name: "Move Write the draft to column" })
    await user.selectOptions(move, "done")
    expect(within(screen.getByRole("region", { name: "Done" })).getByText("Write the draft")).toBeVisible()
    expect(screen.getByRole("combobox", { name: "Move Write the draft to column" })).toHaveFocus()
  })

  it("reorders with controls or drag and drop without mutating the source array", async () => {
    const user = userEvent.setup()
    const items = Object.freeze([
      { id: "one", label: "One" },
      { id: "two", label: "Two" },
      { id: "three", label: "Three" },
    ])
    const onReorder = vi.fn()
    render(<SortableList label="Steps" items={items} onReorder={onReorder} />)
    await user.click(screen.getByRole("button", { name: "Move Two up" }))
    expect(onReorder).toHaveBeenCalledWith([items[1], items[0], items[2]])
    const rows = screen.getAllByRole("listitem")
    const dataTransfer = { setData: vi.fn(), effectAllowed: "", dropEffect: "" }
    fireEvent.dragStart(rows[2], { dataTransfer })
    fireEvent.dragOver(rows[0], { dataTransfer })
    fireEvent.drop(rows[0], { dataTransfer })
    expect(onReorder).toHaveBeenLastCalledWith([items[2], items[0], items[1]])
    expect(items.map(({ id }) => id)).toEqual(["one", "two", "three"])
  })

  it("shows the selected day's events and updates the agenda after calendar navigation", async () => {
    const user = userEvent.setup()
    render(
      <EventCalendar
        defaultValue={new Date(2026, 0, 18)}
        events={[{ id: "demo", title: "Customer demo", date: new Date(2026, 0, 19, 9) }]}
      />,
    )
    expect(screen.getByText("No events")).toBeVisible()
    await user.click(screen.getByRole("button", { name: /January 19, 2026/ }))
    expect(screen.getByText("Customer demo")).toBeVisible()
  })

  it("opens a date-labeled Gantt task and displays a readable activity timeline", async () => {
    const user = userEvent.setup()
    render(
      <>
        <GanttTimeline
          tasks={[
            {
              id: "a",
              title: "Prototype",
              start: "2026-01-05",
              end: "2026-01-07",
              description: "Draft the first screen.",
            },
            { id: "b", title: "Invalid", start: "2026-02-30", end: "2026-04-12" },
          ]}
        />
        <ActivityTimeline
          items={[
            { id: "event", title: "Avery started a draft", dateTime: "2026-01-06", timeLabel: "Jan 6" },
          ]}
        />
      </>,
    )
    expect(screen.queryByText("Invalid")).not.toBeInTheDocument()
    await user.click(screen.getByText("Prototype"))
    expect(screen.getByText("Draft the first screen.")).toBeVisible()
    expect(screen.getByText("Jan 6")).toHaveAttribute("datetime", "2026-01-06")
  })

  it("disambiguates repeated local meeting times during fall-back", async () => {
    const user = userEvent.setup()
    const book = vi.fn()
    render(
      <MeetingScheduler
        timeZone="America/New_York"
        slots={[
          { id: "first", start: "2026-11-01T05:00:00Z", end: "2026-11-01T05:30:00Z" },
          { id: "second", start: "2026-11-01T06:00:00Z", end: "2026-11-01T06:30:00Z" },
        ]}
        onSchedule={book}
      />,
    )
    const times = within(screen.getByRole("group", { name: "Meeting times" }))
    const [first, second] = times.getAllByRole("button")
    expect(first).toHaveAccessibleName(/1:00 AM.*GMT-4/)
    expect(second).toHaveAccessibleName(/1:00 AM.*GMT-5/)
    await user.click(second)
    await user.click(screen.getByRole("button", { name: "Schedule" }))
    expect(book).toHaveBeenCalledExactlyOnceWith("second")
  })

  it("accepts available meeting times and rejects invalid or unavailable slots", async () => {
    const user = userEvent.setup()
    const book = vi.fn()
    render(
      <MeetingScheduler
        timeZone="America/Los_Angeles"
        slots={[
          { id: "available", start: "2026-01-19T02:00:00Z", end: "2026-01-19T02:30:00Z" },
          { id: "busy", start: "2026-01-19T03:00:00Z", end: "2026-01-19T03:30:00Z", disabled: true },
          { id: "bad", start: "invalid", end: "invalid" },
        ]}
        onSchedule={book}
      />,
    )
    expect(screen.getByText("America/Los_Angeles")).toBeVisible()
    expect(screen.getByRole("button", { name: /7:00 PM/ })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Schedule" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: /6:00 PM/ }))
    await user.click(screen.getByRole("button", { name: "Schedule" }))
    expect(book).toHaveBeenCalledWith("available")
  })
})

describe("collaboration", () => {
  it("submits trimmed replies scoped to one comment and rejects empty drafts", async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <CommentThread
        comments={[{ id: "avery", author: "Avery", body: "Please check the title." }]}
        onComment={submit}
      />,
    )
    expect(screen.getByRole("button", { name: "Post comment" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Reply to Avery" }))
    const body = screen.getByRole("textbox", { name: "Reply to Avery" })
    expect(body).toHaveFocus()
    await user.type(body, "  Updated it.  ")
    await user.click(screen.getByRole("button", { name: "Post reply" }))
    expect(submit).toHaveBeenCalledWith("Updated it.", "avery")
    expect(screen.getByRole("textbox", { name: "Comment" })).toHaveValue("")
  })

  it("changes the assignee and displays status with a text equivalent", async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    render(
      <>
        <AssigneePicker value={null} people={[{ id: "avery", name: "Avery" }]} onValueChange={assign} />
        <LivePresence people={[{ id: "avery", name: "Avery", status: "online" }]} />
      </>,
    )
    await user.click(screen.getByRole("combobox", { name: "Assignee" }))
    await user.click(await screen.findByRole("option", { name: "Avery" }))
    expect(assign).toHaveBeenCalledWith("avery")
    expect(within(screen.getByRole("list", { name: "Live presence" })).getByText("Online")).toBeVisible()
  })

  it("filters unread notifications and leaves keyboard focus on a usable control when one is removed", async () => {
    const user = userEvent.setup()
    function Inbox() {
      const [read, setRead] = useState(false)
      return (
        <NotificationCenter
          items={[{ id: "review", title: "Review assigned", read }]}
          onMarkRead={() => setRead(true)}
        />
      )
    }
    render(<Inbox />)
    await user.click(screen.getByRole("button", { name: "Unread" }))
    await user.click(screen.getByRole("button", { name: "Mark Review assigned as read" }))
    expect(screen.getByText("No unread notifications")).toBeVisible()
    expect(screen.getByRole("button", { name: "Unread" })).toHaveFocus()
  })
})

it("localizes collaboration controls while preserving comment reply target and draft", async () => {
  const user = userEvent.setup()
  const post = vi.fn()
  const comments = [{ id: "avery", author: "Avery", body: "Preserve this comment" }]
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <CommentThread comments={comments} onComment={post} />
      <ActivityTimeline items={[]} />
      <AssigneePicker people={[]} value={null} onValueChange={vi.fn()} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("Preserve this comment")).toBeVisible()
  expect(screen.getByText("暂无近期动态")).toBeVisible()
  expect(screen.getByRole("combobox", { name: "负责人" })).toBeVisible()
  expect(screen.getByText("未分配")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "回复 Avery" }))
  await user.type(screen.getByRole("textbox", { name: "回复 Avery" }), "draft")
  rerender(
    <LimoLocaleProvider locale="en">
      <CommentThread comments={comments} onComment={post} />
      <ActivityTimeline items={[]} />
      <AssigneePicker people={[]} value={null} onValueChange={vi.fn()} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("textbox", { name: "Reply to Avery" })).toHaveValue("draft")
  await user.click(screen.getByRole("button", { name: "Post reply" }))
  expect(post).toHaveBeenCalledWith("draft", "avery")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <CommentThread comments={[]} emptyLabel="Host empty" label="Host comments" />
      <ActivityTimeline items={[]} emptyLabel="Host activity" />
      <AssigneePicker
        people={[]}
        value={null}
        onValueChange={vi.fn()}
        label="Host assignee"
        unassignedLabel="Host unassigned"
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("region", { name: "Host comments" })).toBeVisible()
  expect(screen.getByText("Host empty")).toBeVisible()
  expect(screen.getByText("Host activity")).toBeVisible()
  expect(screen.getByRole("combobox", { name: "Host assignee" })).toBeVisible()
  expect(screen.getByText("Host unassigned")).toBeVisible()
})

it("preserves meeting selection and unread filter while translating planning controls", async () => {
  const user = userEvent.setup()
  const schedule = vi.fn()
  const read = vi.fn()
  const slots = [
    { id: "morning", start: "2026-12-19T01:30:00Z", end: "2026-12-19T02:00:00Z" },
    { id: "afternoon", start: "2026-12-19T07:00:00Z", end: "2026-12-19T07:30:00Z" },
  ]
  const items = [
    { id: "unread", title: "Raw unread", read: false },
    { id: "read", title: "Raw read", read: true },
  ]
  function View({ chinese }: { chinese: boolean }) {
    return (
      <LimoLocaleProvider locale={chinese ? "zh-CN" : "en"}>
        <MeetingScheduler timeZone="Asia/Shanghai" slots={slots} onSchedule={schedule} />
        <NotificationCenter items={items} onMarkRead={read} />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View chinese={false} />)
  const meeting = screen.getByRole("group", { name: "Meeting times" })
  const [first] = within(meeting).getAllByRole("button")
  await user.click(first)
  await user.click(screen.getByRole("button", { name: "Unread" }))
  rerender(<View chinese />)
  expect(screen.getByRole("group", { name: "会议时段" })).toBe(meeting)
  expect(first).toHaveAttribute("aria-pressed", "true")
  await user.click(screen.getByRole("button", { name: "安排会议" }))
  expect(schedule).toHaveBeenCalledWith("morning")
  expect(screen.getByRole("button", { name: "未读" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByText("Raw read")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "将 Raw unread 标为已读" }))
  expect(read).toHaveBeenCalledWith("unread")
})
