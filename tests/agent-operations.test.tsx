import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  AgentSchedules,
  ContextBreakdown,
  CostBreakdown,
  EvaluationResults,
  MemoryManager,
  ModelTraffic,
  RateLimitNotice,
  TraceFlameGraph,
  UsageBudget,
} from "../src/ai/operations"

it("shows budget usage, cost totals and meter details", () => {
  render(
    <>
      <UsageBudget label="Monthly calls" used={120} limit={100} />
      <CostBreakdown
        costs={[
          { id: "input", label: "Input tokens", amount: 1.2 },
          { id: "output", label: "Output tokens", amount: 2.3 },
        ]}
      />
      <ContextBreakdown limit={500} sources={[{ id: "text", label: "Messages", tokens: 125 }]} />
    </>,
  )
  expect(screen.getByRole("meter", { name: "Monthly calls" })).toHaveAttribute("value", "100")
  expect(screen.getByText("20 over budget")).toBeVisible()
  expect(screen.getByText("$3.50")).toBeVisible()
  expect(screen.getByText("25%")).toBeVisible()
})

it("filters evaluations and delegates schedule toggles and memory removals", async () => {
  const onEnabledChange = vi.fn()
  const onRemove = vi.fn()
  const user = userEvent.setup()
  render(
    <>
      <EvaluationResults
        results={[
          { id: "1", label: "Lookup", status: "passed" },
          { id: "2", label: "Citation", status: "failed", detail: "Source missing" },
        ]}
      />
      <AgentSchedules
        schedules={[{ id: "1", label: "Weekly digest", timing: "Monday at 09:00", enabled: true }]}
        onEnabledChange={onEnabledChange}
      />
      <MemoryManager
        memories={[{ id: "1", label: "Workspace", text: "Prefers weekly summaries" }]}
        onRemove={onRemove}
      />
    </>,
  )
  await user.click(screen.getByRole("checkbox", { name: "Show failed cases only" }))
  expect(screen.queryByText("Lookup")).toBeNull()
  expect(screen.getByText("Citation")).toBeVisible()
  await user.click(screen.getByRole("switch", { name: "Weekly digest" }))
  expect(onEnabledChange).toHaveBeenCalledWith("1", false)
  await user.click(screen.getByRole("button", { name: "Remove Workspace" }))
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }))
  expect(onRemove).toHaveBeenCalledWith("1")
})

it("exposes traffic values, retry and selectable nested trace spans", async () => {
  const retry = vi.fn()
  const onSelect = vi.fn()
  const user = userEvent.setup()
  render(
    <>
      <RateLimitNotice onRetry={retry} />
      <ModelTraffic models={[{ id: "m", label: "Model A", requests: 12, errors: 2 }]} />
      <TraceFlameGraph
        label="Run"
        spans={[
          {
            id: "read",
            label: "Read",
            start: 10,
            duration: 8,
            children: [{ id: "parse", label: "Parse", start: 11, duration: 3 }],
          },
        ]}
        onSelect={onSelect}
      />
    </>,
  )
  await user.click(screen.getByRole("button", { name: "Retry" }))
  expect(retry).toHaveBeenCalledOnce()
  expect(screen.getByRole("row", { name: "Model A 12 2" })).toBeVisible()
  const parse = screen.getByRole("button", { name: "Parse, 3 ms" })
  parse.focus()
  await user.keyboard("{Enter}")
  expect(onSelect).toHaveBeenCalledWith("parse")
  expect(screen.getByText("Started at 11 ms")).toBeVisible()
})

it("enables retry after the reset time elapses without a host rerender", () => {
  vi.useFakeTimers()
  try {
    render(<RateLimitNotice resetAt={new Date(Date.now() + 1000)} onRetry={vi.fn()} />)
    const retry = screen.getByRole("button", { name: "Retry" })
    expect(retry).toBeDisabled()
    act(() => vi.advanceTimersByTime(1000))
    expect(retry).toBeEnabled()
  } finally {
    vi.useRealTimers()
  }
})
