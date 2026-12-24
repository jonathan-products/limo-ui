import { fireEvent, render, screen, within } from "@testing-library/react"
import { LimoLocaleProvider } from "@limo-ui/react"
import { expect, it, vi } from "vitest"
import type { Summary } from "./engine"
import { Retention, retentionCopy } from "./Retention"

function fixture(): Summary {
  return {
    counts: [6, 0, 0, 0],
    people: [[], [], [], []],
    medianHours: [0, null, null, null],
    cohorts: [
      {
        from: "2026-05-04",
        to: "2026-05-10",
        size: 3,
        ids: ["a", "b", "c"],
        values: [2, 0, 1, null],
        members: [["a", "b"], [], ["b"], null],
      },
      {
        from: "2026-05-11",
        to: "2026-05-17",
        size: 1,
        ids: ["d"],
        values: [0, 1, null, null],
        members: [[], ["d"], null, null],
      },
      {
        from: "2026-05-18",
        to: "2026-05-24",
        size: 2,
        ids: ["e", "f"],
        values: [null, null, null, null],
        members: [null, null, null, null],
      },
    ],
  }
}
function props() {
  const current = fixture()
  const baseline = {
    ...fixture(),
    cohorts: [{ ...fixture().cohorts[0], from: "2026-04-06", to: "2026-04-12" }],
  }
  return { locale: "en" as const, current, baseline, comparisonLabel: "Previous period", inspect: vi.fn() }
}
const btn = (name: RegExp) => screen.getByRole("button", { name })
const table = () => within(screen.getByRole("table"))
it("publishes complete nonempty locale resources", () => {
  expect(Object.keys(retentionCopy.en)).toEqual(Object.keys(retentionCopy["zh-CN"]))
  for (const words of Object.values(retentionCopy))
    expect(Object.values(words).every((v) => v.trim().length)).toBe(true)
})
it("weights only observed cohorts and passes the exact disjoint ID lists for each week", () => {
  const data = props()
  render(<Retention {...data} />)
  expect(btn(/^Week 1/)).toHaveTextContent("50%")
  expect(btn(/^Week 2/)).toHaveTextContent("25%")
  expect(btn(/^Week 3/)).toHaveTextContent("33.3%")
  expect(btn(/^Week 4/)).toHaveTextContent("—")
  expect(screen.getByText(/−16.7 pp/)).toBeVisible()
  fireEvent.click(btn(/^Returned/))
  expect(data.inspect).toHaveBeenLastCalledWith(
    ["a", "b"],
    expect.stringContaining("Week 1"),
    expect.any(HTMLButtonElement),
  )
  fireEvent.click(btn(/^Did not return/))
  expect(data.inspect).toHaveBeenLastCalledWith(
    ["c", "d"],
    expect.stringContaining("Week 1"),
    expect.any(HTMLButtonElement),
  )
  fireEvent.click(btn(/^Week 2/))
  fireEvent.click(btn(/^Returned/))
  expect(data.inspect).toHaveBeenLastCalledWith(
    ["d"],
    expect.stringContaining("Week 2"),
    expect.any(HTMLButtonElement),
  )
})
it("previews on hover, restores on leave, pins a keyboard cell and preserves locale selection", () => {
  const data = props()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <Retention {...data} />
    </LimoLocaleProvider>,
  )
  const cell = table().getByText("33.3%")
  fireEvent.pointerOver(cell, { pointerType: "mouse" })
  expect(screen.getByRole("status")).toHaveTextContent("1 / 3")
  fireEvent.pointerLeave(screen.getByRole("table").parentElement!.parentElement!)
  expect(screen.getByRole("status")).toHaveTextContent("2 / 4")
  fireEvent.focus(cell)
  expect(screen.getByRole("status")).toHaveTextContent("1 / 3")
  fireEvent.click(btn(/^Did not return/))
  expect(data.inspect).toHaveBeenCalledWith(
    ["a", "c"],
    expect.stringContaining("Week 3"),
    expect.any(HTMLButtonElement),
  )
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Retention {...data} locale="zh-CN" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("status")).toHaveTextContent("1 / 3")
  fireEvent.click(btn(/^已回访/))
  expect(data.inspect).toHaveBeenLastCalledWith(
    ["b"],
    expect.stringContaining("第 3 周"),
    expect.any(HTMLButtonElement),
  )
})
it("distinguishes observed zero, missing baselines and incomplete periods", () => {
  const data = props()
  const { rerender } = render(<Retention {...data} />)
  fireEvent.click(table().getAllByText("0%")[1])
  expect(btn(/^Returned/)).toBeDisabled()
  expect(btn(/^Did not return/)).toBeEnabled()
  expect(screen.getByText("No matching cohort")).toBeVisible()
  fireEvent.click(btn(/^Week 4/))
  expect(screen.getByRole("status")).toHaveTextContent("Observation incomplete")
  expect(btn(/^Did not return/)).toBeDisabled()
  rerender(<Retention {...data} baseline={null} current={{ ...data.current, cohorts: [] }} />)
  expect(screen.queryByText("Previous period")).toBeNull()
  expect(screen.getByRole("status")).toHaveTextContent("No matching cohort")
})
it("compares the same cohort index and discloses the comparison denominator", () => {
  const data = props()
  render(<Retention {...data} />)
  expect(screen.getByText("Previous period")).toBeVisible()
  expect(screen.getByText("2 / 3")).toBeVisible()
  fireEvent.click(table().getAllByText("0%")[0])
  expect(screen.getByText("0 pp")).toBeVisible()
  expect(screen.getByRole("status")).toHaveTextContent("0 / 3")
  fireEvent.click(btn(/^Week 2/))
  expect(screen.getByText("+25 pp")).toBeVisible()
})
