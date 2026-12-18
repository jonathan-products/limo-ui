import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { RunTrace, type TraceSpan } from "@limo-ui/react"

const spans = [
  {
    id: "event",
    parentId: "request",
    name: "Saved result",
    startMs: 360,
    durationMs: 0,
    status: "complete",
  },
  { id: "request", name: "Prepare release", startMs: 0, durationMs: 400, status: "complete" },
  {
    id: "read",
    parentId: "request",
    name: "Read notes",
    startMs: 100,
    durationMs: 200,
    status: "error",
    details: "The file is unavailable.",
  },
  { id: "publish", name: "Publish report", startMs: 400, durationMs: 0, status: "pending" },
] as const satisfies readonly TraceSpan[]

describe("RunTrace", () => {
  it("positions nested spans in chronological order and marks instant events", () => {
    const { container } = render(<RunTrace title="Release check" spans={spans} />)
    const trace = screen.getByRole("region", { name: "Release check" })
    const rows = within(trace).getAllByRole("button")
    expect(rows).toHaveLength(4)
    expect(rows[0]).toHaveAccessibleName("Prepare release Complete")
    expect(rows[1]).toHaveAccessibleName("Read notes Error")
    expect(rows[2]).toHaveAccessibleName("Saved result Complete")
    expect(rows[3]).toHaveAccessibleName("Publish report Pending")
    expect(rows[1]).toHaveAccessibleDescription(
      "started at 100 ms, duration 200 ms, child of Prepare release",
    )
    const bars = container.querySelectorAll<HTMLElement>(".limo-trace-bar")
    expect(bars[1]).toHaveStyle("--limo-trace-start: 25%; --limo-trace-width: 50%")
    expect(bars[2]).toHaveAttribute("data-instant")
    expect(bars[2]).toHaveStyle("--limo-trace-start: 90%; --limo-trace-width: 0%")
  })

  it("moves selection immediately on focus and supports Arrow keys and endpoints", async () => {
    const user = userEvent.setup()
    render(<RunTrace title="Release check" spans={spans} />)
    const first = screen.getByRole("button", { name: "Prepare release Complete" })
    const read = screen.getByRole("button", { name: "Read notes Error" })
    const publish = screen.getByRole("button", { name: "Publish report Pending" })
    await user.tab()
    expect(screen.getByRole("searchbox", { name: "Filter spans" })).toHaveFocus()
    await user.tab()
    expect(first).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(read).toHaveFocus()
    expect(read).toHaveAttribute("aria-pressed", "true")
    const inspector = screen.getByRole("region", { name: "Span details" })
    expect(inspector).toHaveTextContent("The file is unavailable.")
    await user.keyboard("{End}{ArrowDown}")
    expect(publish).toHaveFocus()
    await user.keyboard("{ArrowUp}")
    expect(screen.getByRole("button", { name: "Saved result Complete" })).toHaveFocus()
    await user.keyboard("{Home}{ArrowUp}")
    expect(first).toHaveFocus()
    await user.click(read)
    expect(inspector).toHaveTextContent("Read notes")
  })

  it("scales a sub-millisecond run to the full axis", () => {
    const { container } = render(
      <RunTrace title="Quick operation" spans={[{ ...spans[1], durationMs: 0.25 }]} />,
    )
    expect(screen.getByText("0.25 ms", { selector: ".limo-trace-ticks span" })).toBeVisible()
    expect(container.querySelector(".limo-trace-bar")).toHaveStyle("--limo-trace-width: 100%")
  })

  it("filters by name or status, keeps matching ancestors, and preserves the trace time range", async () => {
    const user = userEvent.setup()
    const { container } = render(<RunTrace title="Release check" spans={spans} />)
    await user.click(screen.getByRole("button", { name: "Publish report Pending" }))
    const search = screen.getByRole("searchbox", { name: "Filter spans" })
    await user.type(search, " ERROR ")
    expect(screen.getByRole("status")).toHaveTextContent("2 of 4 spans")
    expect(screen.getByRole("button", { name: "Prepare release Complete" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Publish report Pending" })).toBeNull()
    expect(container.querySelectorAll(".limo-trace-bar")[1]).toHaveStyle("--limo-trace-width: 50%")
    await user.clear(search)
    expect(screen.getByRole("button", { name: "Publish report Pending" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await user.type(search, "unknown")
    expect(screen.getByRole("status")).toHaveTextContent("No spans match")
    expect(screen.queryByRole("region", { name: "Span details" })).toBeNull()
  })

  it("uses the latest span order and details when the host updates its data", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<RunTrace title="Release check" spans={spans} />)
    await user.click(screen.getByRole("button", { name: "Read notes Error" }))

    rerender(
      <RunTrace
        title="Release check"
        spans={[spans[3], spans[1], { ...spans[2], startMs: 370, details: "Retry scheduled." }, spans[0]]}
      />,
    )
    const read = screen.getByRole("button", { name: "Read notes Error" })
    expect(read).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("region", { name: "Span details" })).toHaveTextContent("Retry scheduled.")
    read.focus()
    await user.keyboard("{ArrowUp}")
    expect(screen.getByRole("button", { name: "Saved result Complete" })).toHaveFocus()

    await act(async () => rerender(<RunTrace title="Release check" spans={[spans[1], spans[3]]} />))
    const fallback = screen.getByRole("button", { name: "Prepare release Complete" })
    expect(fallback).toHaveAttribute("aria-pressed", "true")
    expect(fallback).toHaveFocus()
    expect(screen.getByRole("region", { name: "Span details" })).not.toHaveTextContent("Retry scheduled.")
  })

  it("focuses the trace title when the host removes the focused span and all remaining spans", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<RunTrace title="Release check" spans={spans} />)
    await user.click(screen.getByRole("button", { name: "Read notes Error" }))

    await act(async () => rerender(<RunTrace title="Release check" spans={[]} />))
    expect(screen.getByText("Release check")).toHaveFocus()
    expect(screen.getByRole("status")).toHaveTextContent("No spans recorded")
  })

  it("leaves focus in the search field or outside the trace when spans are removed", async () => {
    const user = userEvent.setup()
    const view = (visibleSpans: readonly TraceSpan[]) => (
      <>
        <RunTrace title="Release check" spans={visibleSpans} />
        <button type="button">Next trace</button>
      </>
    )
    const { rerender } = render(view(spans))
    await user.click(screen.getByRole("button", { name: "Prepare release Complete" }))
    await user.tab({ shift: true })
    const search = screen.getByRole("searchbox")
    expect(search).toHaveFocus()
    await act(async () => rerender(view([spans[3]])))
    expect(search).toHaveFocus()

    await user.tab()
    expect(screen.getByRole("button", { name: "Publish report Pending" })).toHaveFocus()
    await user.tab()
    const next = screen.getByRole("button", { name: "Next trace" })
    expect(next).toHaveFocus()
    await act(async () => rerender(view([])))
    expect(next).toHaveFocus()
  })

  it("shows an empty run and handles non-finite times, duplicate IDs, and malformed ancestry", () => {
    const { container, rerender } = render(<RunTrace title="Release check" spans={[]} />)
    expect(screen.getByRole("status")).toHaveTextContent("No spans recorded")
    rerender(
      <RunTrace
        title="Release check"
        spans={[
          { ...spans[0], id: "cycle-first", parentId: "cycle-second", name: "Cycle one", startMs: -12 },
          {
            ...spans[1],
            id: "cycle-second",
            parentId: "cycle-first",
            name: "Cycle two",
            durationMs: Infinity,
          },
          { ...spans[2], parentId: "missing", startMs: NaN, durationMs: -8 },
          { ...spans[2], name: "Duplicate" },
        ]}
      />,
    )
    expect(screen.getAllByRole("button")).toHaveLength(3)
    expect(screen.getByRole("button", { name: "Read notes Error" })).toHaveAccessibleDescription(
      "started at 0 ms, duration 0 ms",
    )
    expect(screen.queryByRole("button", { name: "Duplicate" })).toBeNull()
    for (const bar of container.querySelectorAll(".limo-trace-bar")) {
      expect(bar).toHaveAttribute("data-instant")
      expect(bar).toHaveStyle("--limo-trace-start: 0%; --limo-trace-width: 0%")
    }
  })
})
